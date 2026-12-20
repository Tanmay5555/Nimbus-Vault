'use client'

import { useState, useCallback, useEffect } from 'react'
import { PLAN_RULES, getPlanRule } from '@/config/plans'

const DEFAULT_MEMBERSHIP = {
    tier: 'free',
    status: 'active',
    source: 'default',
    storageUsedBytes: 0,
    storageLimitBytes: PLAN_RULES.free.storageLimitBytes,
    validUntil: null,
    rules: PLAN_RULES.free,
}

export function useMembership({ user, addToast }) {
    const [membership, setMembership] = useState(DEFAULT_MEMBERSHIP)
    const [loading, setLoading] = useState(false)
    const [redeeming, setRedeeming] = useState(false)

    const refreshMembership = useCallback(async () => {
        if (!user?.id) {
            setMembership(DEFAULT_MEMBERSHIP)
            return DEFAULT_MEMBERSHIP
        }
        setLoading(true)
        try {
            const res = await fetch('/api/membership/me', { cache: 'no-store' })
            if (!res.ok) return null
            const data = await res.json()
            const normalized = {
                tier: data.tier || 'free',
                status: data.status || 'active',
                source: data.source || 'default',
                storageUsedBytes: Number(data.storageUsedBytes || 0),
                storageLimitBytes: Number(data.storageLimitBytes || getPlanRule(data.tier).storageLimitBytes),
                validUntil: data.validUntil || null,
                rules: data.rules || getPlanRule(data.tier),
            }
            setMembership(normalized)
            return normalized
        } catch {
            return null
        } finally {
            setLoading(false)
        }
    }, [user?.id])

    useEffect(() => {
        refreshMembership()
    }, [refreshMembership])

    const redeemPromoCode = useCallback(
        async (code) => {
            const trimmed = typeof code === 'string' ? code.trim() : ''
            if (!trimmed) {
                addToast?.('Enter a promo code to redeem.', 'error')
                return false
            }
            setRedeeming(true)
            try {
                const res = await fetch('/api/membership/redeem', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ code: trimmed }),
                })
                const data = await res.json().catch(() => ({}))
                if (!res.ok) {
                    addToast?.(data.error || 'Failed to redeem promo code.', 'error')
                    return false
                }
                if (data.membership) {
                    setMembership(data.membership)
                } else {
                    await refreshMembership()
                }
                addToast?.('Membership upgraded successfully!', 'success')
                return true
            } catch {
                addToast?.('Network error while redeeming promo code.', 'error')
                return false
            } finally {
                setRedeeming(false)
            }
        },
        [addToast, refreshMembership]
    )

    const limit = Math.max(membership.storageLimitBytes, 1)
    const usagePercentage = Math.min((membership.storageUsedBytes / limit) * 100, 100)
    const isOverQuota = membership.storageUsedBytes > membership.storageLimitBytes
    const isUploadBlocked = membership.storageUsedBytes >= membership.storageLimitBytes
    const isNearQuota = !isUploadBlocked && usagePercentage >= 85
    const isDowngradedOverQuota = membership.status === 'expired' && isOverQuota

    return {
        membership,
        loading,
        redeeming,
        usagePercentage,
        isNearQuota,
        isOverQuota,
        isUploadBlocked,
        isDowngradedOverQuota,
        refreshMembership,
        redeemPromoCode,
    }
}
