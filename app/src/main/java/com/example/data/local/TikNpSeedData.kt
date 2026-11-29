package com.example.data.local

import com.example.data.model.CoinPackage
import com.example.data.model.CreatorProfile
import com.example.data.model.GiftItem
import com.example.data.model.GiftRarity
import com.example.data.model.HashtagSummary
import com.example.data.model.LiveChatMessage
import com.example.data.model.LiveSession
import com.example.data.model.MusicTrack
import com.example.data.model.NotificationCategory

object TikNpSeedData {

    const val MY_USER_ID = "me"

    val creators: List<CreatorProfile> = listOf(
        CreatorProfile(
            id = "c1",
            username = "sita_pokhara",
            displayName = "Sita Gurung",
            bio = "Paragliding, Phewa sunrise & Annapurna trails from Pokhara.",
            location = "Pokhara, Nepal",
            verified = true,
            followersCount = 148200,
            followingCount = 312,
            likesCount = 2410000,
            isFollowing = true,
            genreKey = "travel",
            isLiveNow = true
        ),
        CreatorProfile(
            id = "c2",
            username = "momo_dai",
            displayName = "Bikash Tamang",
            bio = "Rating every momo stall from Patan to Jhamsikhel.",
            location = "Lalitpur, Nepal",
            verified = true,
            followersCount = 92400,
            followingCount = 188,
            likesCount = 1350000,
            isFollowing = true,
            genreKey = "food",
            isLiveNow = false
        ),
        CreatorProfile(
            id = "c3",
            username = "sarangi_sessions",
            displayName = "Prakash Gandharba",
            bio = "Traditional Sarangi meets lo-fi Kathmandu rooftop beats.",
            location = "Kathmandu, Nepal",
            verified = true,
            followersCount = 215000,
            followingCount = 94,
            likesCount = 4120000,
            isFollowing = false,
            genreKey = "music",
            isLiveNow = true
        ),
        CreatorProfile(
            id = "c4",
            username = "mustang_rider",
            displayName = "Dipesh Thakali",
            bio = "Upper Mustang moto-vlogs & Himalayan passes.",
            location = "Jomsom, Mustang",
            verified = false,
            followersCount = 67800,
            followingCount = 205,
            likesCount = 890000,
            isFollowing = false,
            genreKey = "travel",
            isLiveNow = false
        ),
        CreatorProfile(
            id = "c5",
            username = "ktm_comedy_club",
            displayName = "Roshni & Niraj",
            bio = "Nepali family skits, New Road traffic & relatable humor.",
            location = "Kathmandu, Nepal",
            verified = true,
            followersCount = 312000,
            followingCount = 120,
            likesCount = 6840000,
            isFollowing = true,
            genreKey = "comedy",
            isLiveNow = false
        ),
        CreatorProfile(
            id = "c6",
            username = "nep_tech_lab",
            displayName = "Sujan Adhikari",
            bio = "Budget phones, coding in Nepal & indie hardware builds.",
            location = "Biratnagar, Nepal",
            verified = false,
            followersCount = 44500,
            followingCount = 156,
            likesCount = 420000,
            isFollowing = false,
            genreKey = "technology",
            isLiveNow = true
        ),
        CreatorProfile(
            id = "c7",
            username = "everest_runner",
            displayName = "Pasang Sherpa",
            bio = "High-altitude trail running & Khumbu morning routines.",
            location = "Namche Bazaar",
            verified = true,
            followersCount = 184000,
            followingCount = 74,
            likesCount = 3290000,
            isFollowing = false,
            genreKey = "sports",
            isLiveNow = false
        ),
        CreatorProfile(
            id = "c8",
            username = "thamel_threads",
            displayName = "Anisha Shakya",
            bio = "Dhaka weave streetwear, thrift flips & Kathmandu lookbooks.",
            location = "Thamel, Kathmandu",
            verified = false,
            followersCount = 58900,
            followingCount = 410,
            likesCount = 745000,
            isFollowing = false,
            genreKey = "fashion",
            isLiveNow = false
        ),
        CreatorProfile(
            id = "c9",
            username = "pubg_nepal_pro",
            displayName = "Kiran Magar",
            bio = "Clutch montages, custom rooms & Nepali esports scrims.",
            location = "Butwal, Nepal",
            verified = true,
            followersCount = 264000,
            followingCount = 89,
            likesCount = 5190000,
            isFollowing = false,
            genreKey = "gaming",
            isLiveNow = true
        )
    )

    fun seedPostEntities(now: Long): List<VideoPostEntity> = listOf(
        VideoPostEntity(
            id = "p1",
            creatorId = "c1",
            creatorUsername = "sita_pokhara",
            creatorDisplayName = "Sita Gurung",
            creatorVerified = true,
            caption = "Golden hour above Phewa Lake! Machhapuchhre looked surreal this morning 🏔️✨",
            hashtagsCsv = "#Pokhara,#NepalTravel,#PhewaLake,#Himalayas",
            soundTitle = "Resham Firiri Lo-Fi",
            soundArtist = "Prakash Gandharba",
            durationSec = 24,
            likesCount = 42800,
            commentsCount = 4,
            sharesCount = 1920,
            savesCount = 6340,
            viewsCount = 512000,
            isLiked = false,
            isSaved = false,
            genreKey = "travel",
            videoUri = null,
            isDraft = false,
            visibility = "Public",
            createdAtLabel = "2h ago",
            createdAtEpoch = now - 7_200_000L
        ),
        VideoPostEntity(
            id = "p2",
            creatorId = "c2",
            creatorUsername = "momo_dai",
            creatorDisplayName = "Bikash Tamang",
            creatorVerified = true,
            caption = "Hidden Patan courtyard buff jhol momo for NPR 160 — worth the 20 min wait!",
            hashtagsCsv = "#MomoHunt,#KathmanduFood,#Patan,#NepaliFood",
            soundTitle = "Thamel Groove",
            soundArtist = "Kathmandu Beats",
            durationSec = 31,
            likesCount = 28900,
            commentsCount = 2,
            sharesCount = 1140,
            savesCount = 4810,
            viewsCount = 348000,
            isLiked = true,
            isSaved = true,
            genreKey = "food",
            videoUri = null,
            isDraft = false,
            visibility = "Public",
            createdAtLabel = "4h ago",
            createdAtEpoch = now - 14_400_000L
        ),
        VideoPostEntity(
            id = "p3",
            creatorId = "c3",
            creatorUsername = "sarangi_sessions",
            creatorDisplayName = "Prakash Gandharba",
            creatorVerified = true,
            caption = "Rainy Kathmandu rooftop Sarangi jam at midnight 🎻🌧️",
            hashtagsCsv = "#Sarangi,#NepaliMusic,#KathmanduNights,#Acoustic",
            soundTitle = "Midnight Sarangi",
            soundArtist = "Prakash Gandharba",
            durationSec = 42,
            likesCount = 74200,
            commentsCount = 2,
            sharesCount = 5210,
            savesCount = 12400,
            viewsCount = 890000,
            isLiked = false,
            isSaved = false,
            genreKey = "music",
            videoUri = null,
            isDraft = false,
            visibility = "Public",
            createdAtLabel = "6h ago",
            createdAtEpoch = now - 21_600_000L
        ),
        VideoPostEntity(
            id = "p4",
            creatorId = "c5",
            creatorUsername = "ktm_comedy_club",
            creatorDisplayName = "Roshni & Niraj",
            creatorVerified = true,
            caption = "When your mom finds out you spent your Dashain dakshina on momos 😂",
            hashtagsCsv = "#NepaliComedy,#Dashain,#Relatable,#Kathmandu",
            soundTitle = "New Road Rush",
            soundArtist = "Roshni & Niraj",
            durationSec = 19,
            likesCount = 112000,
            commentsCount = 1,
            sharesCount = 9430,
            savesCount = 8120,
            viewsCount = 1420000,
            isLiked = false,
            isSaved = false,
            genreKey = "comedy",
            videoUri = null,
            isDraft = false,
            visibility = "Public",
            createdAtLabel = "9h ago",
            createdAtEpoch = now - 32_400_000L
        ),
        VideoPostEntity(
            id = "p5",
            creatorId = "c4",
            creatorUsername = "mustang_rider",
            creatorDisplayName = "Dipesh Thakali",
            creatorVerified = false,
            caption = "Crossing Kagbeni wind corridor into Upper Mustang — pure Mars vibes on Earth.",
            hashtagsCsv = "#UpperMustang,#NepalTravel,#MotoVlog,#Adventure",
            soundTitle = "Himalayan Wind",
            soundArtist = "Mustang Echoes",
            durationSec = 36,
            likesCount = 31500,
            commentsCount = 1,
            sharesCount = 1450,
            savesCount = 5320,
            viewsCount = 415000,
            isLiked = false,
            isSaved = false,
            genreKey = "travel",
            videoUri = null,
            isDraft = false,
            visibility = "Public",
            createdAtLabel = "12h ago",
            createdAtEpoch = now - 43_200_000L
        ),
        VideoPostEntity(
            id = "p6",
            creatorId = "c7",
            creatorUsername = "everest_runner",
            creatorDisplayName = "Pasang Sherpa",
            creatorVerified = true,
            caption = "5:30 AM warm-up run above Namche Bazaar at 3,440m altitude!",
            hashtagsCsv = "#Everest,#TrailRunning,#Sherpa,#FitnessNepal",
            soundTitle = "High Altitude Pulse",
            soundArtist = "Khumbu Studio",
            durationSec = 28,
            likesCount = 63900,
            commentsCount = 1,
            sharesCount = 2940,
            savesCount = 7200,
            viewsCount = 735000,
            isLiked = false,
            isSaved = false,
            genreKey = "sports",
            videoUri = null,
            isDraft = false,
            visibility = "Public",
            createdAtLabel = "1d ago",
            createdAtEpoch = now - 86_400_000L
        ),
        VideoPostEntity(
            id = "p7",
            creatorId = "c8",
            creatorUsername = "thamel_threads",
            creatorDisplayName = "Anisha Shakya",
            creatorVerified = false,
            caption = "Styled handwoven Palpali Dhaka jacket 3 ways for Kathmandu autumn 🍂",
            hashtagsCsv = "#DhakaFashion,#NepaliStyle,#Thamel,#Lookbook",
            soundTitle = "Kathmandu Sunset",
            soundArtist = "Studio Lalit",
            durationSec = 22,
            likesCount = 19400,
            commentsCount = 0,
            sharesCount = 680,
            savesCount = 3490,
            viewsCount = 210000,
            isLiked = false,
            isSaved = false,
            genreKey = "fashion",
            videoUri = null,
            isDraft = false,
            visibility = "Public",
            createdAtLabel = "1d ago",
            createdAtEpoch = now - 108_000_000L
        ),
        VideoPostEntity(
            id = "p8",
            creatorId = "c6",
            creatorUsername = "nep_tech_lab",
            creatorDisplayName = "Sujan Adhikari",
            creatorVerified = false,
            caption = "Built a solar-powered weather node for Ilam tea gardens under NPR 4,500!",
            hashtagsCsv = "#TechNepal,#DIYElectronics,#Ilam,#Makers",
            soundTitle = "Circuit Dreams",
            soundArtist = "Birat Synth",
            durationSec = 39,
            likesCount = 22100,
            commentsCount = 0,
            sharesCount = 1120,
            savesCount = 4150,
            viewsCount = 264000,
            isLiked = false,
            isSaved = false,
            genreKey = "technology",
            videoUri = null,
            isDraft = false,
            visibility = "Public",
            createdAtLabel = "2d ago",
            createdAtEpoch = now - 172_800_000L
        ),
        VideoPostEntity(
            id = "p9",
            creatorId = "c9",
            creatorUsername = "pubg_nepal_pro",
            creatorDisplayName = "Kiran Magar",
            creatorVerified = true,
            caption = "1v4 clutch in Kathmandu Cup finals — reaction audio at the end! 🎮🔥",
            hashtagsCsv = "#NepalEsports,#Gaming,#Clutch,#Butwal",
            soundTitle = "Cyber Arena",
            soundArtist = "Kiran Magar",
            durationSec = 26,
            likesCount = 54300,
            commentsCount = 0,
            sharesCount = 3100,
            savesCount = 4920,
            viewsCount = 680000,
            isLiked = false,
            isSaved = false,
            genreKey = "gaming",
            videoUri = null,
            isDraft = false,
            visibility = "Public",
            createdAtLabel = "2d ago",
            createdAtEpoch = now - 190_000_000L
        ),
        VideoPostEntity(
            id = "p_me_1",
            creatorId = MY_USER_ID,
            creatorUsername = "aarav_ktm",
            creatorDisplayName = "Aarav Shrestha",
            creatorVerified = false,
            caption = "Morning chiya & Boudhanath kora walk before Kathmandu wakes up ☕🕊️",
            hashtagsCsv = "#Boudha,#Kathmandu,#ChiyaTime,#MorningVibes",
            soundTitle = "Resham Firiri Lo-Fi",
            soundArtist = "Prakash Gandharba",
            durationSec = 18,
            likesCount = 1240,
            commentsCount = 1,
            sharesCount = 84,
            savesCount = 195,
            viewsCount = 14800,
            isLiked = false,
            isSaved = false,
            genreKey = "lifestyle",
            videoUri = null,
            isDraft = false,
            visibility = "Public",
            createdAtLabel = "3d ago",
            createdAtEpoch = now - 259_200_000L
        ),
        VideoPostEntity(
            id = "p_draft_1",
            creatorId = MY_USER_ID,
            creatorUsername = "aarav_ktm",
            creatorDisplayName = "Aarav Shrestha",
            creatorVerified = false,
            caption = "Nagarkot sunrise timelapse test clip — add voiceover before posting",
            hashtagsCsv = "#Nagarkot,#Sunrise,#Draft",
            soundTitle = "Himalayan Wind",
            soundArtist = "Mustang Echoes",
            durationSec = 15,
            likesCount = 0,
            commentsCount = 0,
            sharesCount = 0,
            savesCount = 0,
            viewsCount = 0,
            isLiked = false,
            isSaved = false,
            genreKey = "travel",
            videoUri = null,
            isDraft = true,
            visibility = "Private",
            createdAtLabel = "Draft",
            createdAtEpoch = now - 300_000_000L
        )
    )

    fun seedComments(now: Long): List<PostCommentEntity> = listOf(
        PostCommentEntity("cm1", "p1", "Bikash Tamang", "momo_dai", "Pokhara sunrise never misses! 😍", 142, false, "1h ago", null, now - 3_600_000L),
        PostCommentEntity("cm2", "p1", "Sita Gurung", "sita_pokhara", "Come visit this weekend dai!", 38, false, "48m ago", "cm1", now - 2_880_000L),
        PostCommentEntity("cm3", "p1", "Anisha Shakya", "thamel_threads", "The colors over Phewa are unreal ✨", 64, true, "35m ago", null, now - 2_100_000L),
        PostCommentEntity("cm4", "p1", "Pasang Sherpa", "everest_runner", "Adding Annapurna base camp next?", 29, false, "20m ago", null, now - 1_200_000L),
        PostCommentEntity("cm5", "p2", "Roshni & Niraj", "ktm_comedy_club", "Drop the exact Patan galli location ASAP!", 215, true, "3h ago", null, now - 10_800_000L),
        PostCommentEntity("cm6", "p2", "Bikash Tamang", "momo_dai", "Right behind Golden Temple east gate!", 87, false, "2h ago", "cm5", now - 7_200_000L),
        PostCommentEntity("cm7", "p3", "Sita Gurung", "sita_pokhara", "Instant goosebumps 🎻", 312, false, "5h ago", null, now - 18_000_000L),
        PostCommentEntity("cm8", "p3", "Aarav Shrestha", "aarav_ktm", "Need this track on my next Nagarkot reel!", 54, false, "4h ago", null, now - 14_400_000L),
        PostCommentEntity("cm9", "p4", "Kiran Magar", "pubg_nepal_pro", "Too accurate 😂😂", 410, false, "8h ago", null, now - 28_800_000L),
        PostCommentEntity("cm10", "p5", "Aarav Shrestha", "aarav_ktm", "Dream ride! How was the road past Jomsom?", 23, false, "10h ago", null, now - 36_000_000L),
        PostCommentEntity("cm11", "p6", "Sujan Adhikari", "nep_tech_lab", "Pure inspiration brother!", 41, false, "20h ago", null, now - 72_000_000L),
        PostCommentEntity("cm12", "p_me_1", "Sita Gurung", "sita_pokhara", "Nothing beats morning chiya at Boudha!", 19, false, "2d ago", null, now - 172_800_000L)
    )

    val liveCategories = listOf(
        "For You", "Gaming", "Music", "Entertainment", "Education",
        "Lifestyle", "Travel", "Food", "Sports", "Technology", "Just Chatting"
    )

    val liveSessions: List<LiveSession> = listOf(
        LiveSession(
            id = "live1",
            hostId = "c3",
            hostName = "Prakash Gandharba",
            hostUsername = "sarangi_sessions",
            hostVerified = true,
            title = "Live Sarangi & Acoustic Requests from Patan Durbar 🎻",
            category = "Music",
            viewerCount = 1840,
            giftGoalCurrent = 3650,
            giftGoalTarget = 5000,
            isScheduled = false,
            genreKey = "music"
        ),
        LiveSession(
            id = "live2",
            hostId = "c1",
            hostName = "Sita Gurung",
            hostUsername = "sita_pokhara",
            hostVerified = true,
            title = "Lakeside Sunset Walk & Q&A for Pokhara Travelers 🌅",
            category = "Travel",
            viewerCount = 960,
            giftGoalCurrent = 1400,
            giftGoalTarget = 2500,
            isScheduled = false,
            genreKey = "travel"
        ),
        LiveSession(
            id = "live3",
            hostId = "c9",
            hostName = "Kiran Magar",
            hostUsername = "pubg_nepal_pro",
            hostVerified = true,
            title = "Nepal Scrims Custom Room — Viewer Squads Welcome 🎮",
            category = "Gaming",
            viewerCount = 2420,
            giftGoalCurrent = 4100,
            giftGoalTarget = 6000,
            isScheduled = false,
            genreKey = "gaming"
        ),
        LiveSession(
            id = "live4",
            hostId = "c6",
            hostName = "Sujan Adhikari",
            hostUsername = "nep_tech_lab",
            hostVerified = false,
            title = "Building an Open Nepali Speech Dataset Live 💻",
            category = "Technology",
            viewerCount = 410,
            giftGoalCurrent = 620,
            giftGoalTarget = 1500,
            isScheduled = false,
            genreKey = "technology"
        ),
        LiveSession(
            id = "live5",
            hostId = "c2",
            hostName = "Bikash Tamang",
            hostUsername = "momo_dai",
            hostVerified = true,
            title = "Midnight Street Food Crawl in Basantapur",
            category = "Food",
            viewerCount = 0,
            giftGoalCurrent = 0,
            giftGoalTarget = 2000,
            isScheduled = true,
            scheduledTimeLabel = "Tonight • 8:30 PM NPT",
            genreKey = "food"
        ),
        LiveSession(
            id = "live6",
            hostId = "c5",
            hostName = "Roshni & Niraj",
            hostUsername = "ktm_comedy_club",
            hostVerified = true,
            title = "Sunday Improv Roast & Viewer Skits",
            category = "Entertainment",
            viewerCount = 0,
            giftGoalCurrent = 0,
            giftGoalTarget = 3000,
            isScheduled = true,
            scheduledTimeLabel = "Tomorrow • 7:00 PM NPT",
            genreKey = "comedy"
        )
    )

    val initialLiveChat: List<LiveChatMessage> = listOf(
        LiveChatMessage("lc1", "sita_pokhara", "Namaste everyone! Sound is crystal clear 🙌"),
        LiveChatMessage("lc2", "momo_dai", "Play Resham Firiri next please!"),
        LiveChatMessage("lc3", "ktm_comedy_club", "sent a Himalayan Crown", isGift = true, giftEmoji = "👑"),
        LiveChatMessage("lc4", "thamel_threads", "Greetings from Thamel ✨")
    )

    val musicTracks: List<MusicTrack> = listOf(
        MusicTrack("m1", "Resham Firiri Lo-Fi", "Prakash Gandharba", 30, 84200, "music"),
        MusicTrack("m2", "Thamel Groove", "Kathmandu Beats", 28, 53100, "food"),
        MusicTrack("m3", "Himalayan Wind", "Mustang Echoes", 35, 41900, "travel"),
        MusicTrack("m4", "Midnight Sarangi", "Prakash Gandharba", 42, 92400, "music"),
        MusicTrack("m5", "New Road Rush", "Roshni & Niraj", 20, 67500, "comedy"),
        MusicTrack("m6", "Kathmandu Sunset", "Studio Lalit", 24, 38200, "fashion")
    )

    val trendingHashtags: List<HashtagSummary> = listOf(
        HashtagSummary("#Pokhara", 18400, 14_200_000, "travel"),
        HashtagSummary("#MomoHunt", 12900, 9_800_000, "food"),
        HashtagSummary("#Sarangi", 8400, 7_100_000, "music"),
        HashtagSummary("#NepaliComedy", 24100, 21_500_000, "comedy"),
        HashtagSummary("#UpperMustang", 6200, 5_400_000, "travel"),
        HashtagSummary("#NepalEsports", 15300, 12_700_000, "gaming"),
        HashtagSummary("#DhakaFashion", 4900, 3_200_000, "fashion"),
        HashtagSummary("#TechNepal", 5100, 3_900_000, "technology")
    )

    // Matches apps/user/src/data/demo.ts coinPackages
    val coinPackages: List<CoinPackage> = listOf(
        CoinPackage("pkg_100", coins = 100, bonusCoins = 0, priceNpr = 100),
        CoinPackage("pkg_500", coins = 500, bonusCoins = 50, priceNpr = 450, badge = "+10% Bonus", isPopular = true),
        CoinPackage("pkg_1000", coins = 1000, bonusCoins = 150, priceNpr = 850, badge = "Best Value"),
        CoinPackage("pkg_5000", coins = 5000, bonusCoins = 1000, priceNpr = 4000, badge = "+20% Bonus"),
        CoinPackage("pkg_10000", coins = 10000, bonusCoins = 2500, priceNpr = 7500, badge = "Creator Tier")
    )

    // Matches demo.ts + backend/src/database/migrations/1700000000017-seed-gifts.ts
    val giftCatalog: List<GiftItem> = listOf(
        GiftItem("g_rose", "Rhododendron Rose", "🌹", 10, "Classic", GiftRarity.COMMON, "Nepal's national bloom to brighten a creator's stream."),
        GiftItem("g_chiya", "Masala Chiya", "☕", 25, "Nepal", GiftRarity.COMMON, "Warm cup of spiced Nepali chiya for late-night streams."),
        GiftItem("g_heart", "Neon Heart", "💖", 50, "Classic", GiftRarity.COMMON, "Pulsing TikNP love burst for your favorite creator."),
        GiftItem("g_momo", "Golden Momo Plate", "🥟", 100, "Nepal", GiftRarity.RARE, "Steaming plate of celebratory buff momos with achar."),
        GiftItem("g_star", "Shooting Star", "🌟", 200, "Celestial", GiftRarity.RARE, "Dazzling cyan & gold star streak across the live room."),
        GiftItem("g_sarangi", "Sarangi Encore", "🎻", 350, "Nepal", GiftRarity.EPIC, "Melodic tribute celebrating Nepali folk artistry."),
        GiftItem("g_crown", "Himalayan Crown", "👑", 500, "VIP", GiftRarity.EPIC, "Crown the host as today's top Kathmandu creator."),
        GiftItem("g_diamond", "Everest Diamond", "💎", 500, "VIP", GiftRarity.EPIC, "Crystalline summit jewel with shimmer overlay."),
        GiftItem("g_fire", "Dashain Bonfire", "🔥", 1000, "Celebration", GiftRarity.LEGENDARY, "Roaring celebration flame lighting up the entire room."),
        GiftItem("g_galaxy", "Annapurna Galaxy", "🌌", 5000, "Celestial", GiftRarity.EXCLUSIVE, "Full-screen cosmic Himalayan aurora drop.")
    )

    fun seedWalletTransactions(now: Long): List<WalletTransactionEntity> = listOf(
        WalletTransactionEntity(
            id = "tx1",
            title = "Coin Recharge (1,000 + 150 Bonus)",
            subtitle = "Paid via Khalti • NPR 850 (incl. 10% fee notice)",
            coinDelta = 1150,
            amountNpr = 850,
            provider = "Khalti",
            txType = "credit",
            status = "Completed",
            createdAtLabel = "Yesterday",
            timestamp = now - 86_400_000L
        ),
        WalletTransactionEntity(
            id = "tx2",
            title = "Sent Himalayan Crown 👑",
            subtitle = "To @sarangi_sessions in LIVE Room",
            coinDelta = -500,
            amountNpr = null,
            provider = null,
            txType = "debit",
            status = "Completed",
            createdAtLabel = "Yesterday",
            timestamp = now - 72_000_000L
        ),
        WalletTransactionEntity(
            id = "tx3",
            title = "Coin Recharge (500 + 50 Bonus)",
            subtitle = "Paid via eSewa • NPR 450 (incl. 10% fee notice)",
            coinDelta = 550,
            amountNpr = 450,
            provider = "eSewa",
            txType = "credit",
            status = "Completed",
            createdAtLabel = "3 days ago",
            timestamp = now - 259_200_000L
        ),
        WalletTransactionEntity(
            id = "tx4",
            title = "Sent Shooting Star 🌟",
            subtitle = "To @sita_pokhara",
            coinDelta = -200,
            amountNpr = null,
            provider = null,
            txType = "debit",
            status = "Completed",
            createdAtLabel = "4 days ago",
            timestamp = now - 345_600_000L
        ),
        WalletTransactionEntity(
            id = "tx5",
            title = "Creator Gift Earnings Summary",
            subtitle = "Creator payouts paused under policy review",
            coinDelta = 0,
            amountNpr = 2410,
            provider = "TikNP Policy",
            txType = "credit",
            status = "Pending Policy",
            createdAtLabel = "5 days ago",
            timestamp = now - 432_000_000L
        )
    )

    fun seedGiftHistory(now: Long): List<GiftHistoryEntity> = listOf(
        GiftHistoryEntity("gh1", "Himalayan Crown", "👑", 500, "sarangi_sessions", "sent", "Yesterday", now - 72_000_000L),
        GiftHistoryEntity("gh2", "Shooting Star", "🌟", 200, "sita_pokhara", "sent", "4 days ago", now - 345_600_000L),
        GiftHistoryEntity("gh3", "Golden Momo Plate", "🥟", 100, "momo_dai", "received", "5 days ago", now - 432_000_000L),
        GiftHistoryEntity("gh4", "Dashain Bonfire", "🔥", 1000, "ktm_comedy_club", "received", "1 week ago", now - 604_800_000L)
    )

    fun seedConversations(now: Long): List<ConversationEntity> = listOf(
        ConversationEntity(
            id = "conv1",
            peerId = "c1",
            peerName = "Sita Gurung",
            peerUsername = "sita_pokhara",
            lastMessage = "Sunrise flight slots are open tomorrow at 6 AM!",
            lastTimestampLabel = "12m",
            unreadCount = 2,
            isMuted = false,
            isOnline = true,
            updatedAt = now - 720_000L
        ),
        ConversationEntity(
            id = "conv2",
            peerId = "c2",
            peerName = "Bikash Tamang",
            peerUsername = "momo_dai",
            lastMessage = "Let's film the Patan jhol momo collab this Friday 🥟",
            lastTimestampLabel = "2h",
            unreadCount = 1,
            isMuted = false,
            isOnline = true,
            updatedAt = now - 7_200_000L
        ),
        ConversationEntity(
            id = "conv3",
            peerId = "c3",
            peerName = "Prakash Gandharba",
            peerUsername = "sarangi_sessions",
            lastMessage = "Sent you the clean Resham Firiri WAV stem.",
            lastTimestampLabel = "Yesterday",
            unreadCount = 0,
            isMuted = false,
            isOnline = false,
            updatedAt = now - 86_400_000L
        ),
        ConversationEntity(
            id = "conv4",
            peerId = "c5",
            peerName = "Roshni & Niraj",
            peerUsername = "ktm_comedy_club",
            lastMessage = "Haha that Boudha traffic clip was gold!",
            lastTimestampLabel = "3d",
            unreadCount = 0,
            isMuted = true,
            isOnline = false,
            updatedAt = now - 259_200_000L
        )
    )

    fun seedChatMessages(now: Long): List<ChatMessageEntity> = listOf(
        ChatMessageEntity("msg1", "conv1", false, "Namaste Aarav! Loved your Boudha morning reel.", "9:15 AM", "Yesterday", now - 90_000_000L),
        ChatMessageEntity("msg2", "conv1", true, "Thank you Sita! Planning a Pokhara trip next week.", "9:22 AM", "Yesterday", now - 89_000_000L),
        ChatMessageEntity("msg3", "conv1", false, "Sunrise flight slots are open tomorrow at 6 AM!", "10:40 AM", "Today", now - 720_000L),
        ChatMessageEntity("msg4", "conv2", true, "Yo dai, which Patan spot had the best sesame achar?", "11:05 AM", "Today", now - 10_000_000L),
        ChatMessageEntity("msg5", "conv2", false, "Let's film the Patan jhol momo collab this Friday 🥟", "11:18 AM", "Today", now - 7_200_000L),
        ChatMessageEntity("msg6", "conv3", false, "Sent you the clean Resham Firiri WAV stem.", "4:12 PM", "Yesterday", now - 86_400_000L),
        ChatMessageEntity("msg7", "conv4", false, "Haha that Boudha traffic clip was gold!", "2:30 PM", "Earlier", now - 259_200_000L)
    )

    fun seedNotifications(now: Long): List<NotificationEntity> = listOf(
        NotificationEntity("n1", NotificationCategory.LIKES.name, "c1", "Sita Gurung", "sita_pokhara", "liked your video", "Morning chiya & Boudhanath kora walk", "8m", false, now - 480_000L),
        NotificationEntity("n2", NotificationCategory.COMMENTS.name, "c2", "Bikash Tamang", "momo_dai", "replied to your comment", "\"Right behind Golden Temple east gate!\"", "32m", false, now - 1_920_000L),
        NotificationEntity("n3", NotificationCategory.FOLLOWERS.name, "c8", "Anisha Shakya", "thamel_threads", "started following you", null, "1h", false, now - 3_600_000L),
        NotificationEntity("n4", NotificationCategory.LIVE.name, "c3", "Prakash Gandharba", "sarangi_sessions", "is LIVE now: Live Sarangi & Acoustic Requests", null, "2h", true, now - 7_200_000L),
        NotificationEntity("n5", NotificationCategory.MENTIONS.name, "c5", "Roshni & Niraj", "ktm_comedy_club", "mentioned you in a caption", "#Kathmandu creator meetup this Saturday", "5h", true, now - 18_000_000L)
    )
}
