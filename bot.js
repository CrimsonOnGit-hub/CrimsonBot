const { Client, GatewayIntentBits } = require('discord.js');
const admin = require('firebase-admin');

// 1. Initialize Firebase Admin
const serviceAccount = require('./serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});
const db = admin.firestore();

// 2. Initialize Discord Bot
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.DirectMessages // Important if you want them to DM the bot
    ],
    partials: ['CHANNEL'] 
});

client.once('ready', () => {
    console.log(`CrimsonFlame Linker Bot is online as ${client.user.tag}!`);
});

client.on('messageCreate', async (message) => {
    // Ignore other bots
    if (message.author.bot) return;

    // Check if message starts with !link
    if (message.content.startsWith('!link')) {
        const args = message.content.split(' ');
        
        // Ensure they provided a code
        if (args.length < 2) {
            return message.reply("Please provide your 6-digit code. Example: `!link 123456`");
        }
        
        const code = args[1].trim();

        try {
            // Search Firebase for the user with this code
            const usersRef = db.collection('users');
            const snapshot = await usersRef.where('linkCode', '==', code).get();

            if (snapshot.empty) {
                return message.reply("Invalid or expired code. Please generate a new one on the CrimsonFlame dashboard.");
            }

            // Code found! Update the user's document
            let userId = "";
            snapshot.forEach(doc => {
                userId = doc.id;
            });

            await usersRef.doc(userId).update({
                discordId: message.author.id,
                discordUsername: message.author.username,
                discordAvatar: message.author.displayAvatarURL(),
                linkCode: null // Clear the code so it can't be used again
            });

            message.reply("Success! Your Discord account has been linked to your CrimsonFlame profile. Check your dashboard!");

        } catch (error) {
            console.error("Error linking account:", error);
            message.reply("An internal error occurred while trying to link your account.");
        }
    }
});

// Put your Discord Bot Token here (Get this from Discord Developer Portal)
// We tell it to look for a secure environment variable on Render
client.login(process.env.DISCORD_TOKEN);
