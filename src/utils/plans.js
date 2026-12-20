import { PLAN_RULES, PLAN_TIERS } from '@/config/plans'
import { formatFileSize } from '@/utils/format'

export const MEMBERSHIP_PLANS = PLAN_TIERS.map((tierId) => {
    const rule = PLAN_RULES[tierId]
    return {
        id: rule.id,
        name: rule.name,
        tagline: rule.tagline,
        monthlyPrice: rule.monthlyPrice,
        yearlyPrice: rule.yearlyPrice,
        storage: `${formatFileSize(rule.storageLimitBytes)} secure storage`,
        maxFileSize: `${formatFileSize(rule.maxFileSizeBytes)} max per file`,
        popular: Boolean(rule.popular),
        features: [
            `Up to ${formatFileSize(rule.maxFileSizeBytes)} per single file`,
            rule.allowPasswordLinks
                ? 'Password-protected & expiring share links'
                : 'Public expiring share links (upgrade for password locks)',
            rule.versionRetentionDays > 0
                ? `${rule.versionRetentionDays}-day file version retention`
                : 'In-browser previews & AI assistant',
        ],
    }
})
