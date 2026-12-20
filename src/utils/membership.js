import { getPlanRule } from '@/config/plans'

export function isMissingMigrationRpcError(error) {
    const msg = error?.message || ''
    return (
        error?.code === 'PGRST202' ||
        error?.code === 'PGRST205' ||
        error?.code === '42883' ||
        error?.code === '42P01' ||
        /Could not find the function/i.test(msg) ||
        /Could not find the table/i.test(msg) ||
        /does not exist/i.test(msg)
    )
}

async function computeStorageBucketUsageBytes(supabase, userId) {
    const rootPrefix = `${userId}/`
    const queue = [rootPrefix]
    let totalBytes = 0
    let visitedPrefixes = 0
    const MAX_PREFIXES = 100

    while (queue.length > 0 && visitedPrefixes < MAX_PREFIXES) {
        const prefix = queue.shift()
        visitedPrefixes += 1
        const { data, error } = await supabase.storage
            .from('files')
            .list(prefix, { limit: 1000, offset: 0 })

        if (error || !Array.isArray(data)) continue

        for (const item of data) {
            if (item.metadata) {
                totalBytes += Number(item.metadata.size || 0)
            } else if (item.name && item.name !== 'avatars') {
                queue.push(`${prefix}${item.name}/`)
            }
        }
    }

    return totalBytes
}

export async function fetchEffectiveMembership(supabase, userId) {
    const { data, error } = await supabase.rpc('get_or_refresh_membership', {
        p_user_id: userId,
    })

    if (error) {
        if (isMissingMigrationRpcError(error)) {
            const freeRule = getPlanRule('free')
            const { data: items, error: vaultError } = await supabase
                .from('vault_items')
                .select('size_bytes')
                .eq('user_id', userId)

            let usedBytes = 0
            if (!vaultError && Array.isArray(items)) {
                usedBytes = items.reduce((sum, item) => sum + Number(item.size_bytes || 0), 0)
            } else if (supabase?.storage?.from) {
                usedBytes = await computeStorageBucketUsageBytes(supabase, userId)
            }

            return {
                tier: 'free',
                status: 'active',
                source: 'fallback',
                migrationPending: true,
                storageUsedBytes: usedBytes,
                storageLimitBytes: freeRule.storageLimitBytes,
                validUntil: null,
                rules: freeRule,
            }
        }
        throw new Error(error.message || 'Failed to load membership')
    }

    const row = Array.isArray(data) ? data[0] : data
    if (!row) {
        const freeRule = getPlanRule('free')
        return {
            tier: 'free',
            status: 'active',
            source: 'default',
            storageUsedBytes: 0,
            storageLimitBytes: freeRule.storageLimitBytes,
            validUntil: null,
            rules: freeRule,
        }
    }

    const tier = row.tier_id || 'free'
    const rules = getPlanRule(tier)

    return {
        tier,
        status: row.status || 'active',
        source: row.source || 'default',
        storageUsedBytes: Number(row.storage_used_bytes || 0),
        storageLimitBytes: Number(row.storage_limit_bytes || rules.storageLimitBytes),
        validUntil: row.valid_until || null,
        rules,
    }
}
