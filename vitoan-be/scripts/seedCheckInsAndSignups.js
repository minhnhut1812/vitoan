require('dotenv').config({ path: './.env' });
const mongoose = require('mongoose');
const User = require('../models/User');
const CheckIn = require('../models/CheckIn');

const vnDayKey = (d = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const y = parts.find((p) => p.type === "year")?.value;
  const m = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  return `${y}-${m}-${day}`;
};

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  const students = await User.find({ role: 'Student' });
  const todayKey = vnDayKey();
  console.log('Today key (VN):', todayKey);

  // 1. CheckIn for today: 6 students
  const checkinStudents = students.slice(0, 6);
  for (const stu of checkinStudents) {
    await CheckIn.updateOne(
      { student: stu._id, dayKey: todayKey },
      {
        $set: {
          student: stu._id,
          dayKey: todayKey,
          streak: Math.floor(Math.random() * 5) + 1,
          rewardPoints: 10,
        },
      },
      { upsert: true }
    );
  }
  console.log(`Seeded ${checkinStudents.length} checkins for today (${todayKey})`);

  // 2. Distribute 7 students across the 7 days for signups
  // Days: 2026-11-20 to 2026-11-26
  const targetSignups = [
    { username: 'sim.dangkhoa24', date: '2026-11-21T08:30:00.000Z' },
    { username: 'sim.anhthu23',   date: '2026-11-22T09:15:00.000Z' },
    { username: 'sim.giabao12',   date: '2026-11-22T14:20:00.000Z' },
    { username: 'sim.hongnhung17', date: '2026-11-23T10:05:00.000Z' },
    { username: 'sim.maianh13',   date: '2026-11-24T16:45:00.000Z' },
    { username: 'sim.bichngoc19', date: '2026-11-25T11:10:00.000Z' },
    { username: 'minhnhut18111',  date: '2026-11-26T08:00:00.000Z' },
  ];

  for (const s of targetSignups) {
    const created = new Date(s.date);
    const lastLogin = new Date(created.getTime() + 2 * 3600 * 1000); // 2 hours after creation
    await User.collection.updateOne(
      { username: s.username },
      { $set: { createdAt: created, lastLoginAt: lastLogin } }
    );
  }
  console.log('Updated createdAt and lastLoginAt for student signups');

  await mongoose.disconnect();
  console.log('Done.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
