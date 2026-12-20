export const PLAN_TIERS = ['free', 'pro', 'enterprise']

export const PLAN_RULES = {
    free: {
        id: 'free',
        name: 'Free Starter',
        tagline: 'A little room for everyday life',
        monthlyPrice: '₹0',
        yearlyPrice: '₹0',
        storageLimitBytes: 1 * 1024 * 1024 * 1024, // 1 GB
        maxFileSizeBytes: 50 * 1024 * 1024, // 50 MB
        allowPublicShare: true,
        allowPasswordLinks: false,
        versionRetentionDays: 0,
    },
    pro: {
        id: 'pro',
        name: 'Pro Vault',
        tagline: 'Space to keep a little more',
        monthlyPrice: '₹349',
        yearlyPrice: '₹279',
        storageLimitBytes: 50 * 1024 * 1024 * 1024, // 50 GB
        maxFileSizeBytes: 2 * 1024 * 1024 * 1024, // 2 GB
        allowPublicShare: true,
        allowPasswordLinks: true,
        versionRetentionDays: 30,
        popular: true,
    },
    enterprise: {
        id: 'enterprise',
        name: 'Enterprise Vault',
        tagline: 'Room for large teams and archives',
        monthlyPrice: '₹749',
        yearlyPrice: '₹599',
        storageLimitBytes: 500 * 1024 * 1024 * 1024, // 500 GB
        maxFileSizeBytes: 10 * 1024 * 1024 * 1024, // 10 GB
        allowPublicShare: true,
        allowPasswordLinks: true,
        versionRetentionDays: 90,
    },
}

export function getPlanRule(tierId) {
    return PLAN_RULES[tierId] || PLAN_RULES.free
}
