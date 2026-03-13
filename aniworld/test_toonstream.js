const cheerio = require('cheerio');

async function getPage(url) {
    const response = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
    });
    const html = await response.text();
    return cheerio.load(html);
}

function formatImageUrl(imgUrl) {
    if (!imgUrl) return null;
    if (imgUrl.startsWith('//')) {
        return 'https:' + imgUrl;
    }
    return imgUrl;
}

async function testHome() {
    console.log('\n--- Testing Home Page ---');
    const url = 'https://toonstream.dad/home/';
    try {
        const $ = await getPage(url);
        const postsBySection = {};
        const targetSections = ["Latest Episodes", "Latest Series", "Latest Movies"];
        
        // 1. Latest Episodes
        const epSection = $('section.widget_list_episodes');
        if (epSection.length > 0) {
            const sectionTitle = "Latest Episodes";
            postsBySection[sectionTitle] = [];
            epSection.find('article.post').each((j, el) => {
                const title = $(el).find('.entry-title').text().trim();
                const link = $(el).find('a').attr('href');
                const rawImage = $(el).find('img').attr('data-src') || $(el).find('img').attr('src');
                const image = formatImageUrl(rawImage);
                const episode = $(el).find('.num-epi').text().trim() || null;
                if (title && link) postsBySection[sectionTitle].push({ title, link, image, episode });
            });
        }

        // 2. Latest Series & Movies
        $('section.widget_list_movies_series').each((i, section) => {
            let sectionTitle = $(section).find('h3.section-title').text().trim();
            if (sectionTitle === "Latest Series" || sectionTitle === "Latest Movies") {
                postsBySection[sectionTitle] = [];
                $(section).find('article.post').each((j, el) => {
                    const title = $(el).find('.entry-title').text().trim();
                    const link = $(el).find('a').attr('href');
                    const rawImage = $(el).find('img').attr('data-src') || $(el).find('img').attr('src');
                    const image = formatImageUrl(rawImage);
                    const episode = null;
                    if (title && link) postsBySection[sectionTitle].push({ title, link, image, episode });
                });
            }
        });
        
        for (const title of targetSections) {
            if (postsBySection[title]) {
                console.log(`Section: ${title} (${postsBySection[title].length} posts)`);
                if (postsBySection[title].length > 0) {
                    console.log(`  Sample Post: ${postsBySection[title][0].title} - ${postsBySection[title][0].link}`);
                }
            } else {
                console.log(`Section: ${title} (NOT FOUND)`);
            }
        }
        
        for (const section in postsBySection) {
            console.log(`Section: ${section} (${postsBySection[section].length} posts)`);
            if (postsBySection[section].length > 0) {
                console.log(`  Sample Post: ${postsBySection[section][0].title} - ${postsBySection[section][0].link}`);
            }
        }
    } catch (e) {
        console.error('Home Page Test Failed:', e.message);
    }
}

async function testInfo(url) {
    console.log(`\n--- Testing Info Page: ${url} ---`);
    try {
        const $ = await getPage(url);
        const title = $('h1').text().trim();
        const rawImage = $('.post-thumbnail img').first().attr('src') || $('.post-thumbnail img').first().attr('data-src');
        const image = formatImageUrl(rawImage);
        
        const overview = $('.description p').first().text().trim();
        const genres = $('.genres a').map((i, el) => $(el).text().trim()).get();
        let languages = $('.genres').text().split(',').map(s => s.trim()).filter(s => ['Hindi', 'English', 'Japaneses', 'Tamil', 'Telugu'].includes(s));
        const duration = $('.duration').text().trim();
        const year = $('.year').text().trim();
        const seasons = $('.seasons span').text().trim();
        const episodes_count = $('.episodes span').text().trim();
        const cast = $('.loadactor a').map((i, el) => $(el).text().trim()).get();
        
        if (languages.length === 0) {
            const langText = $('.description').text();
            if (langText.includes('Language:')) {
                languages = langText.split('Language:')[1].split('Quality:')[0].split('–').map(s => s.trim());
            }
        }
        
        const episodes = [];
        $('#episode_by_temp li article').each((i, el) => {
            const epTitle = $(el).find('.entry-title').text().trim();
            const epLink = $(el).find('a').attr('href');
            const epNum = $(el).find('.num-epi').text().trim();
            if (epLink) {
                episodes.push({ title: epTitle, link: epLink, episode: epNum });
            }
        });
        
        const seasonList = $('.choose-season .aa-cnt li a').map((i, el) => ({
            name: $(el).text().trim(),
            season: $(el).attr('data-season'),
            post: $(el).attr('data-post')
        })).get();
        
        console.log('Title:', title);
        console.log('Image:', image);
        console.log('Overview:', overview.substring(0, 100) + '...');
        console.log('Genres:', genres.join(', '));
        console.log('Languages:', languages.join(', '));
        console.log('Duration:', duration);
        console.log('Year:', year);
        console.log('Seasons Count:', seasons);
        console.log('Episodes Count:', episodes_count);
        console.log('Season List:', JSON.stringify(seasonList));
        console.log('Cast:', cast.join(', '));
        console.log('Total Episodes Found:', episodes.length);
        if (episodes.length > 0) {
            console.log(`  Sample Episode: ${episodes[0].episode} - ${episodes[0].title}`);
        }
    } catch (e) {
        console.error('Info Page Test Failed:', e.message);
    }
}

async function testStream(url) {
    console.log(`\n--- Testing Stream Page: ${url} ---`);
    try {
        const $ = await getPage(url);
        const streams = [];
        const iframes = $('iframe').map((i, el) => $(el).attr('data-src') || $(el).attr('src')).get();
        
        for (const src of iframes) {
            if (!src) continue;
            if (src.includes('trembed=')) {
                try {
                    console.log(`  Resolving trembed: ${src}`);
                    const $embed = await getPage(src);
                    const finalSrc = $embed('iframe').attr('src') || $embed('iframe').attr('data-src');
                    if (finalSrc) streams.push(finalSrc);
                } catch (e) {
                    console.error('  Failed to resolve trembed:', src);
                }
            } else if (src.includes('player1.php') || src.includes('as-cdn21.top') || src.includes('zephyrflick.top')) {
                streams.push(src);
            }
        }
        
        console.log('Total Streams Found:', streams.length);
        streams.forEach((s, i) => console.log(`  Stream ${i+1}: ${s}`));
    } catch (e) {
        console.error('Stream Page Test Failed:', e.message);
    }
}

async function runTests() {
    await testHome();
    await testInfo('https://toonstream.dad/series/tokyo-ghoul-all/');
    await testStream('https://toonstream.dad/episode/tokyo-ghoul-all-1x1/');
}

if (require.main === module) {
    runTests();
}

module.exports = { testHome, testInfo, testStream, getPage };
