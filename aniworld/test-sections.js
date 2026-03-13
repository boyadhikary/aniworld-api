const cheerio = require('cheerio');

async function test(url) {
    const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    const html = await response.text();
    const $ = cheerio.load(html);
    
    console.log(`\n\n=== ${url} ===`);
    
    const postsBySection = {};
    $('.post').each((i, el) => {
        let sectionTitle = "Other";
        const container = $(el).closest('.wdgt-home, .bixbox, section, .module, .releases');
        
        if (container.length > 0) {
            let heading = container.find('h1, h2, h3, .m-title, .widget-title').first().text().trim();
            // remove View More text that might get crawled
            heading = heading.replace(/View More\s*»?/i, '').trim();
            if (heading) {
                sectionTitle = heading;
            } else {
                 const prevHeading = container.prev('h1, h2, h3, .m-title, .widget-title').text().trim() || container.prev().find('h1, h2, h3').text().trim();
                 if (prevHeading) sectionTitle = prevHeading;
            }
        }
        
        if (sectionTitle === "Other") {
             // Try to find the nearest previous heading among siblings or parents' siblings
             const prevHeading = $(el).closest('.post').prevAll('h2, h3').first().text().trim();
             if (prevHeading) sectionTitle = prevHeading;
        }

        if (!postsBySection[sectionTitle]) {
            postsBySection[sectionTitle] = 0;
        }
        postsBySection[sectionTitle]++;
    });
    
    for (const [title, count] of Object.entries(postsBySection)) {
        console.log(`Section: "${title}" - Posts: ${count}`);
    }
}

async function run() {
    await test('https://watchanimeworld.net/');
    await test('https://animesalt.ac/');
}

run();
