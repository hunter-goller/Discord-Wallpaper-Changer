// Simple HDQWalls Bot by Zaki
require('dotenv').config();
const { Client, GatewayIntentBits, EmbedBuilder, ActivityType } = require('discord.js');
const fetch = (...args) => import('node-fetch').then(({default: f}) => f(...args));
const express = require('express');

const BOT_TOKEN = process.env.BOT_TOKEN;
const CHANNEL_ID = process.env.CHANNEL_ID;
const DISCORD_INVITE = process.env.DISCORD_INVITE || 'https://discord.gg/your-server';

// HDQWalls categories
const CATEGORIES = [
  'games-wallpapers',
  'anime-wallpapers', 
  'computer-wallpapers',
  'others-wallpapers',
  'abstract-wallpapers',
  'nature-wallpapers',
  'space-wallpapers',
  'cars-wallpapers'
];

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages]
});

// Get random wallpaper from HDQWalls
async function getHDQWallpaper() {
  const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
  const categoryName = category.replace('-wallpapers', '').replace('-', ' ');
  
  try {
    const page = Math.floor(Math.random() * 10) + 1; // Random page 1-10
    const url = `https://hdqwalls.com/category/${category}?page=${page}`;
    
    console.log(`🔍 Fetching ${categoryName} from page ${page}`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      timeout: 10000
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const html = await response.text();
    
    // Better regex to find wallpaper URLs
    const imgRegex = /https:\/\/hdqwalls\.com\/wallpapers\/[^"'\s>]+\.(jpg|jpeg|png)/gi;
    const matches = html.match(imgRegex);
    
    if (matches && matches.length > 0) {
      // Filter unique URLs
      const uniqueImages = [...new Set(matches)];
      const randomImage = uniqueImages[Math.floor(Math.random() * uniqueImages.length)];
      
      console.log(`✅ Found ${uniqueImages.length} images, selected: ${randomImage}`);
      return {
        url: randomImage,
        category: categoryName,
        source: 'HDQWalls'
      };
    }
    
    throw new Error('No images found in HTML');
    
  } catch (error) {
    console.log(`❌ HDQWalls failed for ${categoryName}: ${error.message}`);
    
    // Still return the correct category name with fallback image
    return {
      url: `https://source.unsplash.com/1920x1080?${categoryName.replace(' ', ',')}`,
      category: categoryName,
      source: 'Fallback (Unsplash)'
    };
  }
}

// Send wallpaper
async function sendWallpaper() {
  try {
    const channel = await client.channels.fetch(CHANNEL_ID);
    const wallpaper = await getHDQWallpaper();
    
    const embed = new EmbedBuilder()
      .setTitle('🖼️ HDQWalls Wallpaper')
      .setDescription(`**${wallpaper.category.toUpperCase()}** wallpaper\n*Source: ${wallpaper.source}*`)
      .setImage(wallpaper.url)
      .setColor(wallpaper.source === 'HDQWalls' ? 0x00AE86 : 0xFF6B35)
      .setFooter({ text: `HDQWalls Bot by Zaki • ${wallpaper.category}` })
      .setTimestamp();

    await channel.send({ embeds: [embed] });
    console.log(`✅ Sent ${wallpaper.category} wallpaper from ${wallpaper.source}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Bot ready
client.once('ready', async () => {
  console.log(`✅ ${client.user.tag} is online!`);
  console.log(`👨‍💻 Developer: Zaki`);
  console.log(`📺 Channel: ${CHANNEL_ID}`);
  
  // Set status with rotating categories
  const updateStatus = () => {
    const randomCat = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)]
      .replace('-wallpapers', '').replace('-', ' ');
    client.user.setPresence({
      activities: [{ name: `${randomCat} wallpapers | by Zaki`, type: ActivityType.Watching }],
      status: 'online'
    });
  };
  
  updateStatus();
  setInterval(updateStatus, 60000); // Update status every minute
  
  // Send initial wallpaper
  await sendWallpaper();
  
  // Send wallpaper every 30 seconds
  setInterval(sendWallpaper, 30000);
});

// Keep alive server for Render
const app = express();
app.get('/', (req, res) => res.json({ 
  status: 'online', 
  bot: 'HDQWalls Bot by Zaki',
  discord: DISCORD_INVITE 
}));

app.listen(process.env.PORT || 3000, () => {
  console.log('🌐 Server running');
});

// Self-ping for Render (prevent sleeping)
setInterval(async () => {
  if (process.env.RENDER_EXTERNAL_URL) {
    try {
      await fetch(process.env.RENDER_EXTERNAL_URL);
      console.log('🔄 Self-ping');
    } catch (e) {}
  }
}, 14 * 60 * 1000);

client.login(BOT_TOKEN);
