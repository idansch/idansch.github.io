// Paste website campaign links from App Store Connect here. Empty values keep the original links.
const websiteCampaigns = {
    echo: '',
    pitkit: '',
    boop: ''
};

const appById = { id6477832538: 'echo', id6748117264: 'pitkit', id6746448533: 'boop' };

for (const link of document.querySelectorAll('a[href^="https://apps.apple.com/"]')) {
    const id = new URL(link.href).pathname.split('/').pop();
    const app = appById[id];
    if (!app) continue;

    const campaign = websiteCampaigns[app];
    if (campaign && URL.canParse(campaign)) {
        const url = new URL(campaign);
        if (url.origin === 'https://apps.apple.com' && url.pathname.endsWith('/' + id)
            && url.searchParams.get('ct') && url.searchParams.get('pt')) {
            link.href = url.href;
        }
    }

    // Use an existing consent-managed Google tag when available. Never delay navigation.
    link.addEventListener('click', () => {
        window.gtag?.('event', 'app_store_click', {
            app_name: app,
            placement: link.dataset.placement || 'product'
        });
    });
}
