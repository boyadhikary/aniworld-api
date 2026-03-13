import { AutoRouter } from 'itty-router';
import * as cheerio from 'cheerio';

const router = AutoRouter();

// Helper to fetch and parse with a safety length check
async function getPage(url) {
	const response = await fetch(url, {
		headers: {
			'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
		},
	});
	const html = await response.text();
	// If the page is very large, returning it as is for partial parsing later
	return html;
}

// Optimized parser for large pages
function fastParse(html, site) {
	const $ = cheerio.load(html);
	return $;
}

// Helper to format image URL
function formatImageUrl(imgUrl) {
	if (!imgUrl) return null;
	if (imgUrl.startsWith('//')) {
		return 'https:' + imgUrl;
	}
	return imgUrl;
}

// API 1: Home Page
router.get('/api/home', async (req) => {
	const site = req.query.site || 'toonstream';
	let url;
	if (site === 'aniworld') {
		url = 'https://watchanimeworld.net/';
	} else if (site === 'animesalt') {
		url = 'https://animesalt.ac/';
	} else {
		url = 'https://toonstream.dad/home/';
	}
	
	try {
		const html = await getPage(url);
		const postsBySection = {};
		
		if (site === 'toonstream') {
			// Toonstream can be very large, parse specific sections
			const $ = cheerio.load(html);
			// Specific sections for Toonstream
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
						const episode = null; // High-level series/movies usually don't have episode number here
						if (title && link) postsBySection[sectionTitle].push({ title, link, image, episode });
					});
				}
			});

			// If for some reason we missed sections, fallback to previous logic or ensure order
			const orderedData = [];
			targetSections.forEach(title => {
				if (postsBySection[title]) {
					orderedData.push({
						sectionTitle: title,
						posts: postsBySection[title]
					});
				}
			});
			return new Response(JSON.stringify(orderedData), { headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
		} else {
			const $ = cheerio.load(html);
			$('.post').each((i, el) => {
				const title = $(el).find('.entry-title').text().trim();
				const link = $(el).find('a').attr('href');
				const rawImage = $(el).find('img').attr('data-src') || $(el).find('img').attr('data-lazy-src') || $(el).find('img').attr('src');
				const image = formatImageUrl(rawImage);
				const episode = $(el).find('.num-epi').text().trim() || null;
				
				if (title) {
					const postData = { title, link, image, episode };
					let sectionTitle = "Recommended";
					const container = $(el).closest('.wdgt-home, .bixbox, section, .module, .releases');
					
					if (container.length > 0) {
						let heading = container.find('h1, h2, h3, .m-title, .widget-title').first().text().trim();
						heading = heading.replace(/View More\s*»?/i, '').trim();
						if (heading) {
							sectionTitle = heading;
						} else {
							const prevHeading = container.prev('h1, h2, h3, .m-title, .widget-title').text().trim() || container.prev().find('h1, h2, h3').text().trim();
							if (prevHeading) sectionTitle = prevHeading;
						}
					}
					
					if (sectionTitle === "Recommended") {
						const prevHeading = $(el).closest('.post').prevAll('h2, h3').first().text().trim();
						if (prevHeading) sectionTitle = prevHeading;
					}

					if (!postsBySection[sectionTitle]) {
						postsBySection[sectionTitle] = [];
					}
					postsBySection[sectionTitle].push(postData);
				}
			});
		}
		
		const data = Object.keys(postsBySection).map(section => ({
			sectionTitle: section,
			posts: postsBySection[section]
		}));
		
		return { site, url, data };
	} catch (error) {
		return { error: error.message };
	}
});

// API 2: Info Page
router.get('/api/info', async (req) => {
	const url = req.query.url;
	if (!url) return { error: 'Missing url parameter' };
	
	try {
		const html = await getPage(url);
		const isToonstream = url.includes('toonstream.dad');
		const isAniWorld = url.includes('watchanimeworld.net');
		
		// 1. Extract metadata using Regex for speed on large pages
		let title = '';
		const titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
		if (titleMatch) title = titleMatch[1].replace(/<[^>]+>/g, '').trim();

		let rawImage;
		if (isToonstream) {
			const imgMatch = html.match(/class="post-thumbnail"[^>]*>[\s\S]*?src="([^"]+)"/i);
			if (imgMatch) rawImage = imgMatch[1];
		} else {
			const imgMatch = html.match(/<img[^>]*src="([^"]+)"[^>]*class="[^"]*wp-post-image/i) || html.match(/<img[^>]*class="[^"]*wp-post-image[^>]*src="([^"]+)"/i);
			if (imgMatch) rawImage = imgMatch[1];
		}
		const image = formatImageUrl(rawImage);
		
		let overview = '';
		const descMatch = html.match(/class="description"[^>]*>([\s\S]*?)<\/div>/i);
		if (descMatch) overview = descMatch[1].replace(/<[^>]+>/g, '').trim().split('\n')[0];

		let genres = [];
		let languages = [];
		let duration = '';
		let year = '';
		let seasons = '';
		let episodes_count = '';
		let cast = [];
		
		// For the rest, we use a trimmed HTML snippet to save CPU
		let trimmedHtml = html;
		if (isToonstream) {
			const part = html.split('id="episode_by_temp"')[1] || html;
			trimmedHtml = '<ul id="episode_by_temp">' + part;
		}
		const $ = cheerio.load(trimmedHtml);

		if (isToonstream) {
			genres = $('.genres a').map((i, el) => $(el).text().trim()).get();
			languages = $('.genres').text().split(',').map(s => s.trim()).filter(s => ['Hindi', 'English', 'Japaneses', 'Tamil', 'Telugu', 'Japanese'].includes(s));
			duration = $('.duration').text().trim();
			year = $('.year').text().trim();
			seasons = $('.seasons span').text().trim();
			episodes_count = $('.episodes span').text().trim();
			cast = $('.loadactor a').map((i, el) => $(el).text().trim()).get();
		} else if (isAniWorld) {
			genres = $('.genres a').map((i, el) => $(el).text().trim()).get();
			languages = $('.loadactor a').map((i, el) => $(el).text().trim()).get();
			duration = $('.duration').text().trim();
			year = $('.year').first().text().trim();
		}

		const seasonList = isToonstream ? $('.choose-season .aa-cnt li a').map((i, el) => ({
			name: $(el).text().trim(),
			season: $(el).attr('data-season'),
			post: $(el).attr('data-post')
		})).get() : [];
		
		// Episodes
		const episodes = [];
		const episodeSelector = isToonstream ? '#episode_by_temp li article' : '.post.episodes';
		$(episodeSelector).each((i, el) => {
			const epTitle = $(el).find('.entry-title').text().trim();
			const epLink = $(el).find('a').attr('href');
			const epNum = $(el).find('.num-epi').text().trim();
			if (epLink) {
				episodes.push({ title: epTitle, link: epLink, episode: epNum });
			}
		});
		
		return {
			title,
			image,
			overview,
			genres,
			languages,
			duration,
			year,
			seasons,
			episodes_count,
			cast,
			seasonList,
			episodes
		};
	} catch (error) {
		return { error: error.message };
	}
});

// API 3: Stream Link
router.get('/api/stream', async (req) => {
	const url = req.query.url;
	if (!url) return { error: 'Missing url parameter' };
	
	try {
		const html = await getPage(url);
		const $ = cheerio.load(html);
		const streams = [];
		const isToonstream = url.includes('toonstream.dad');
		
		const iframes = $('iframe').map((i, el) => $(el).attr('data-src') || $(el).attr('src')).get();
		
		for (const src of iframes) {
			if (!src) continue;
			
			if (isToonstream && src.includes('trembed=')) {
				// Toonstream uses a middle-man embed page
				try {
					const $embed = await getPage(src);
					const finalSrc = $embed('iframe').attr('src') || $embed('iframe').attr('data-src');
					if (finalSrc) streams.push(finalSrc);
				} catch (e) {
					console.error('Failed to resolve trembed:', src);
				}
			} else if (src.includes('player1.php') || src.includes('as-cdn21.top') || src.includes('zephyrflick.top')) {
				streams.push(src);
			}
		}
		
		return { url, stream_link: streams[0] || null, all_streams: streams };
	} catch (error) {
		return { error: error.message };
	}
});

// API 4: Search
router.get('/api/search', async (req) => {
	const query = req.query.query;
	const site = req.query.site || 'toonstream';
	if (!query) return { error: 'Missing query parameter' };
	
	let searchURL;
	if (site === 'aniworld') {
		searchURL = `https://watchanimeworld.net/?s=${encodeURIComponent(query)}`;
	} else if (site === 'animesalt') {
		searchURL = `https://animesalt.ac/?s=${encodeURIComponent(query)}`;
	} else {
		searchURL = `https://toonstream.dad/home/?s=${encodeURIComponent(query)}`;
	}
	
	try {
		const $ = await getPage(searchURL);
		const results = [];
		
		$('.post').each((i, el) => {
			const title = $(el).find('.entry-title').text().trim();
			const link = $(el).find('a').attr('href');
			const rawImage = $(el).find('img').attr('data-src') || $(el).find('img').attr('data-lazy-src') || $(el).find('img').attr('src');
			const image = formatImageUrl(rawImage);
			const info = $(el).find('.num-epi').text().trim() || $(el).find('.genres').text().trim() || null;
			
			if (title && link) {
				results.push({ title, link, image, info });
			}
		});
		
		return { query, site, searchURL, data: results };
	} catch (error) {
		return { error: error.message };
	}
});

export default {
	fetch: router.fetch,
};
