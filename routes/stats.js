const express = require('express');
const router = express.Router();
const Beat = require('../models/Beat');
const { protect } = require('../middleware/auth');

// @route   GET /api/stats/overview
// @desc    Get overview stats for producer dashboard
// @access  Private
router.get('/overview', protect, async (req, res) => {
  try {
    const producerId = req.user._id;

    const beats = await Beat.find({ producer: producerId });

    const totalBeats = beats.length;
    const publishedBeats = beats.filter(b => b.status === 'published').length;
    const totalPlays = beats.reduce((acc, b) => acc + (b.plays || 0), 0);
    const totalRevenue = beats.reduce((acc, b) => acc + (b.revenue || 0), 0);
    const totalSales = beats.reduce((acc, b) => acc + (b.sales || 0), 0);
    const totalDownloads = beats.reduce((acc, b) => acc + (b.downloads || 0), 0);

    // Top beats by plays
    const topBeats = [...beats]
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 5)
      .map(b => ({
        id: b._id,
        title: b.title,
        plays: b.plays,
        sales: b.sales,
        revenue: b.revenue,
        imageUrl: b.imageUrl,
        genre: b.genre
      }));

    // Genre breakdown
    const genreMap = {};
    beats.forEach(b => {
      if (b.genre) {
        genreMap[b.genre] = (genreMap[b.genre] || 0) + 1;
      }
    });
    const genreBreakdown = Object.entries(genreMap).map(([name, count]) => ({ name, count }));

    // Monthly plays (simulate last 6 months)
    const monthlyData = generateMonthlyData(beats);

    res.json({
      success: true,
      stats: {
        totalBeats,
        publishedBeats,
        totalPlays,
        totalRevenue,
        totalSales,
        totalDownloads,
        topBeats,
        genreBreakdown,
        monthlyData
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

function generateMonthlyData(beats) {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleString('default', { month: 'short', year: '2-digit' });
    months.push({ month: label, plays: 0, revenue: 0, sales: 0 });
  }

  beats.forEach(beat => {
    const beatDate = new Date(beat.createdAt);
    months.forEach(m => {
      const [mon, yr] = m.month.split(' ');
      // Distribute plays across months for demo (real app would track per-month)
      if (beat.plays > 0) {
        m.plays += Math.floor(beat.plays / 6);
      }
      if (beat.revenue > 0) {
        m.revenue += +(beat.revenue / 6).toFixed(2);
      }
    });
  });

  return months;
}

module.exports = router;
