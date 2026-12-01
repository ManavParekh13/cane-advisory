const { getNews } = require('../services/newsService');

// @desc    Live agriculture news (Google News RSS, cached 30 minutes)
// @route   GET /api/news
// @access  Public
exports.listNews = async (req, res) => {
  try {
    const news = await getNews();
    // Let Vercel's CDN serve the same result to everyone for 30 minutes.
    res.set('Cache-Control', news.stale ? 'no-store' : 'public, max-age=300, s-maxage=1800, stale-while-revalidate=3600');
    res.status(200).json({ success: true, data: news });
  } catch (err) {
    res.set('Cache-Control', 'no-store');
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};
