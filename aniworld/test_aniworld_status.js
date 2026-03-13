const cheerio = require('cheerio');

async function getPage(url) {
    console.log(`Fetching: ${url}`);
    const response = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
    });
    console.log(`Status: ${response.status} ${response.statusText}`);
    const html = await response.text();
    console.log(`HTML Length: ${html.length}`);
    return cheerio.load(html);
}

function formatImageUrl(imgUrl) {
    if (!imgUrl) return null;
    if (imgUrl.startsWith('//')) {
        return 'https:' + imgUrl;
    }
    return imgUrl;
}

async function testAniWorldHome() {
    console.log('\n--- Testing AniWorld Home Page ---');
    const url = 'https://watchanimeworld.net/';
    try {
        const $ = await getPage(url);
        const results = [];
        $('.post').each((i, el) => {
            const title = $(el).find('.entry-title').text().trim();
            const link = $(el).find('a').attr('href');
            if (title && link) {
                results.push({ title, link });
            }
        });
        console.log(`Found ${results.length} posts.`);
        if (results.length > 0) {
            console.log(`Sample: ${results[0].title} - ${results[0].link}`);
        } else {
            console.log('No posts found. Scraping logic might be broken or page structure changed.');
        }
    } catch (e) {
        console.error('AniWorld Home Page Test Failed:', e.message);
    }
}

testAniWorldHome();
