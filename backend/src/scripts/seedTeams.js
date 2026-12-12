require('dotenv').config({
  path: require('node:path').resolve(__dirname, '../../.env'),
});

const mongoose = require('mongoose');
const Team = require('../models/Team');

// Leadership and statistics are illustrative seed/demo values, not verified live IPL data.
const teams = [
  {
    name: 'Chennai Super Kings',
    short: 'CSK',
    captain: 'Demo CSK Captain',
    headCoach: 'Demo CSK Head Coach',
    homeGround: 'M. A. Chidambaram Stadium, Chennai',
    titles: 1,
    wins: 4,
    losses: 3,
    points: 8,
  },
  {
    name: 'Delhi Capitals',
    short: 'DC',
    captain: 'Demo DC Captain',
    headCoach: 'Demo DC Head Coach',
    homeGround: 'Arun Jaitley Stadium, Delhi',
    titles: 0,
    wins: 5,
    losses: 5,
    points: 10,
  },
  {
    name: 'Gujarat Titans',
    short: 'GT',
    captain: 'Demo GT Captain',
    headCoach: 'Demo GT Head Coach',
    homeGround: 'Narendra Modi Stadium, Ahmedabad',
    titles: 1,
    wins: 6,
    losses: 4,
    points: 12,
  },
  {
    name: 'Kolkata Knight Riders',
    short: 'KKR',
    captain: 'Demo KKR Captain',
    headCoach: 'Demo KKR Head Coach',
    homeGround: 'Eden Gardens, Kolkata',
    titles: 2,
    wins: 7,
    losses: 3,
    points: 14,
  },
  {
    name: 'Lucknow Super Giants',
    short: 'LSG',
    captain: 'Demo LSG Captain',
    headCoach: 'Demo LSG Head Coach',
    homeGround: 'BRSABV Ekana Cricket Stadium, Lucknow',
    titles: 0,
    wins: 4,
    losses: 6,
    points: 8,
  },
  {
    name: 'Mumbai Indians',
    short: 'MI',
    captain: 'Demo MI Captain',
    headCoach: 'Demo MI Head Coach',
    homeGround: 'Wankhede Stadium, Mumbai',
    titles: 1,
    wins: 6,
    losses: 4,
    points: 12,
  },
  {
    name: 'Punjab Kings',
    short: 'PBKS',
    captain: 'Demo PBKS Captain',
    headCoach: 'Demo PBKS Head Coach',
    homeGround: 'Maharaja Yadavindra Singh International Cricket Stadium, Mullanpur',
    titles: 0,
    wins: 3,
    losses: 7,
    points: 6,
  },
  {
    name: 'Rajasthan Royals',
    short: 'RR',
    captain: 'Demo RR Captain',
    headCoach: 'Demo RR Head Coach',
    homeGround: 'Sawai Mansingh Stadium, Jaipur',
    titles: 1,
    wins: 5,
    losses: 5,
    points: 10,
  },
  {
    name: 'Royal Challengers Bengaluru',
    short: 'RCB',
    captain: 'Demo RCB Captain',
    headCoach: 'Demo RCB Head Coach',
    homeGround: 'M. Chinnaswamy Stadium, Bengaluru',
    titles: 0,
    wins: 6,
    losses: 4,
    points: 12,
  },
  {
    name: 'Sunrisers Hyderabad',
    short: 'SRH',
    captain: 'Demo SRH Captain',
    headCoach: 'Demo SRH Head Coach',
    homeGround: 'Rajiv Gandhi International Cricket Stadium, Hyderabad',
    titles: 1,
    wins: 4,
    losses: 6,
    points: 8,
  },
];

async function seedTeams() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is not configured.');
  }

  let seedError;
  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB.');

    let inserted = 0;
    let updated = 0;
    let unchanged = 0;
    const shorts = teams.map((team) => team.short);
    const existingTeams = await Team.find({ short: { $in: shorts } }).lean();
    const existingByShort = new Map(
      existingTeams.map((team) => [team.short, team])
    );

    for (const team of teams) {
      const existing = existingByShort.get(team.short);
      if (
        existing &&
        Object.entries(team).every(([field, value]) => existing[field] === value)
      ) {
        unchanged += 1;
        console.log(`Already current: ${team.name} (${team.short}).`);
        continue;
      }

      const result = await Team.updateOne(
        { short: team.short },
        { $set: team },
        { upsert: true, runValidators: true }
      );

      if (result.upsertedCount > 0) {
        inserted += 1;
        console.log(`Inserted ${team.name} (${team.short}).`);
      } else if (result.modifiedCount > 0) {
        updated += 1;
        console.log(`Updated ${team.name} (${team.short}).`);
      } else {
        unchanged += 1;
        console.log(`Already current: ${team.name} (${team.short}).`);
      }
    }

    const verifiedCount = await Team.countDocuments({ short: { $in: shorts } });
    if (verifiedCount !== teams.length) {
      throw new Error(
        `Expected ${teams.length} seeded teams, but found ${verifiedCount}.`
      );
    }

    console.log(
      `Seed complete: ${inserted} inserted, ${updated} updated, ${unchanged} unchanged; ${teams.length} teams processed.`
    );
    console.log(`Verified all ${verifiedCount} IPL teams exist.`);
  } catch (error) {
    seedError = error;
    throw error;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      try {
        await mongoose.disconnect();
        console.log('MongoDB connection closed.');
      } catch (closeError) {
        if (seedError) {
          console.error('Failed to close MongoDB connection:', closeError.message);
        } else {
          throw closeError;
        }
      }
    }
  }
}

if (require.main === module) {
  seedTeams().catch((error) => {
    console.error('Team seeding failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = seedTeams;