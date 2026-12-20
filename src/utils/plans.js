export const MEMBERSHIP_PLANS = [
    {
        name: 'Free',
        tagline: 'A little room for everyday life',
        monthlyPrice: '₹0',
        yearlyPrice: '₹0',
        storage: '10 GB secure storage',
        current: true,
        features: [
            'Private user-scoped storage bucket',
            'Password & expiring share links',
            'In-browser previews & AI assistant',
        ],
    },
    {
        name: 'Plus',
        tagline: 'Space to keep a little more',
        monthlyPrice: '₹349',
        yearlyPrice: '₹279',
        storage: '2 TB secure storage',
        popular: true,
        features: [
            'Everything in Free, expanded',
            'Larger single-file upload limits',
            'Priority file previews & search',
        ],
    },
    {
        name: 'Family',
        tagline: 'Room for everyone you love',
        monthlyPrice: '₹749',
        yearlyPrice: '₹599',
        storage: '3 TB secure storage',
        features: [
            'Shared spaces for up to 5 members',
            'Individual private vaults included',
            'Unified storage management',
        ],
    },
]
