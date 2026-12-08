require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./db');
const Volunteer = require('./models/Volunteer');
const Opportunity = require('./models/Opportunity');
const Assignment = require('./models/Assignment');

const at = (days, hour = 10, minute = 0) => {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
};

const past = (days, hour = 10) => {
  const date = at(days, hour);
  return date;
};

async function seedDatabase({ force = false } = {}) {
  if (force) {
    await Promise.all([
      Assignment.deleteMany({}),
      Volunteer.deleteMany({}),
      Opportunity.deleteMany({}),
    ]);
  } else {
    const existing = await Opportunity.countDocuments();
    if (existing > 0) {
      console.log('Database already contains data. Skipping seed.');
      return false;
    }
  }

  const volunteers = await Volunteer.create([
    {
      name: 'Aisha Patel',
      email: 'aisha.patel@example.com',
      phone: '+91 98450 12345',
      city: 'Bengaluru',
      skills: ['Event coordination', 'First aid', 'Public speaking'],
      availability: 'Weekends',
      joinedAt: past(-95),
      notes: 'Comfortable leading small teams and greeting first-time volunteers.',
    },
    {
      name: 'Marcus Lee',
      email: 'marcus.lee@example.com',
      phone: '+91 98860 23456',
      city: 'Mysuru',
      skills: ['Logistics', 'Driving', 'Heavy lifting'],
      availability: 'Flexible',
      joinedAt: past(-81),
    },
    {
      name: 'Sofia Ramirez',
      email: 'sofia.ramirez@example.com',
      phone: '+91 99010 34567',
      city: 'Chennai',
      skills: ['Teaching', 'Storytelling', 'Spanish'],
      availability: 'Weekdays',
      joinedAt: past(-62),
    },
    {
      name: 'Daniel Okafor',
      email: 'daniel.okafor@example.com',
      phone: '+91 90080 45678',
      city: 'Hyderabad',
      skills: ['Gardening', 'Carpentry', 'Teamwork'],
      availability: 'Weekends',
      joinedAt: past(-45),
    },
    {
      name: 'Priya Nair',
      email: 'priya.nair@example.com',
      phone: '+91 97400 56789',
      city: 'Kochi',
      skills: ['Cooking', 'Nutrition', 'Hindi'],
      availability: 'Evenings',
      joinedAt: past(-38),
    },
    {
      name: 'Ethan Brooks',
      email: 'ethan.brooks@example.com',
      phone: '+91 96320 67890',
      city: 'Pune',
      skills: ['Animal care', 'Photography', 'Social media'],
      availability: 'Weekends',
      joinedAt: past(-27),
    },
    {
      name: 'Maya Chen',
      email: 'maya.chen@example.com',
      phone: '+91 95350 78901',
      city: 'Bengaluru',
      skills: ['Data entry', 'Translation', 'Customer service'],
      availability: 'Flexible',
      joinedAt: past(-16),
    },
    {
      name: 'Liam Foster',
      email: 'liam.foster@example.com',
      phone: '+91 94810 89012',
      city: 'Coimbatore',
      skills: ['Painting', 'Carpentry', 'Landscaping'],
      availability: 'Weekdays',
      status: 'Inactive',
      joinedAt: past(-110),
      notes: 'Taking a short break; looking forward to returning next season.',
    },
  ]);

  const opportunities = await Opportunity.create([
    {
      title: 'Community Kitchen Meal Prep',
      category: 'Food Security',
      description:
        'Help our kitchen team prepare 300 wholesome meals for local families. You will chop vegetables, portion meals, and help with safe food packing.',
      location: 'Downtown Community Kitchen',
      mode: 'On-site',
      date: at(1, 16),
      startTime: '16:00',
      endTime: '19:00',
      slots: 10,
      hours: 3,
      skills: ['Cooking', 'Food safety', 'Teamwork'],
      organizer: 'Nourish Collective',
      status: 'Open',
    },
    {
      title: 'Riverfront Cleanup Drive',
      category: 'Environment',
      description:
        'Join neighbors for a morning of litter collection and habitat restoration along the riverfront. Gloves, bags, and refreshments will be provided.',
      location: 'Kaveri River Trail — North Gate',
      mode: 'On-site',
      date: at(3, 8),
      startTime: '08:00',
      endTime: '11:00',
      slots: 20,
      hours: 3,
      skills: ['Outdoor work', 'Teamwork'],
      organizer: 'Clean Rivers Initiative',
      status: 'Open',
    },
    {
      title: 'Reading Buddies at Westside Library',
      category: 'Education',
      description:
        'Spend an afternoon reading aloud and guiding playful literacy activities for children ages 6–10. A short orientation is included.',
      location: 'Westside Public Library',
      mode: 'On-site',
      date: at(5, 15, 30),
      startTime: '15:30',
      endTime: '17:30',
      slots: 8,
      hours: 2,
      skills: ['Teaching', 'Storytelling', 'Patience'],
      organizer: 'Read Together Foundation',
      status: 'Open',
    },
    {
      title: 'Community Garden Build Day',
      category: 'Environment',
      description:
        'Build raised beds, spread compost, and plant the first seedlings at our new neighborhood garden. Tools and lunch are provided.',
      location: 'Green Roots Community Garden',
      mode: 'On-site',
      date: at(8, 10),
      startTime: '10:00',
      endTime: '14:00',
      slots: 15,
      hours: 4,
      skills: ['Gardening', 'Carpentry', 'Heavy lifting'],
      organizer: 'Green Roots',
      status: 'Open',
    },
    {
      title: 'Senior Tech Help Desk',
      category: 'Community',
      description:
        'Help older adults set up their devices, stay safe online, and feel confident using video calls. Bring your patience and a friendly smile.',
      location: 'Sunshine Senior Center',
      mode: 'Hybrid',
      date: at(4, 13),
      startTime: '13:00',
      endTime: '16:00',
      slots: 6,
      hours: 3,
      skills: ['Tech support', 'Patience', 'Customer service'],
      organizer: 'Sunshine Senior Center',
      status: 'Open',
    },
    {
      title: 'Pet Shelter Social Hour',
      category: 'Animals',
      description:
        'Give rescue cats and dogs some much-needed playtime, grooming, and gentle socialization. Training is provided at the start of the shift.',
      location: 'Happy Paws Animal Shelter',
      mode: 'On-site',
      date: at(10, 10),
      startTime: '10:00',
      endTime: '12:00',
      slots: 10,
      hours: 2,
      skills: ['Animal care', 'Patience'],
      organizer: 'Happy Paws',
      status: 'Open',
    },
    {
      title: 'Neighborhood Health Fair',
      category: 'Health',
      description:
        'Support a free community health fair with registration, wayfinding, and family activities. Health professionals will lead all screenings.',
      location: 'Neighborhood Health Pavilion',
      mode: 'On-site',
      date: at(14, 9),
      startTime: '09:00',
      endTime: '14:00',
      slots: 24,
      hours: 4,
      skills: ['Event coordination', 'First aid', 'Public speaking'],
      organizer: 'Community Care Network',
      status: 'Open',
    },
    {
      title: 'Food Bank Sorting Morning',
      category: 'Food Security',
      description:
        'Sort donated pantry staples, check expiration dates, and build family food boxes for the week ahead.',
      location: 'Central Food Bank Warehouse',
      mode: 'On-site',
      date: at(2, 9),
      startTime: '09:00',
      endTime: '12:00',
      slots: 12,
      hours: 3,
      skills: ['Organizing', 'Teamwork'],
      organizer: 'Nourish Collective',
      status: 'Filled',
    },
    {
      title: 'Art Kits for Kids',
      category: 'Arts & Culture',
      description:
        'Assemble creativity kits with crayons, paper, and simple craft supplies for children in after-school programs.',
      location: 'Bright Minds Learning Center',
      mode: 'On-site',
      date: at(-5, 14),
      startTime: '14:00',
      endTime: '16:30',
      slots: 8,
      hours: 2.5,
      skills: ['Crafts', 'Organizing'],
      organizer: 'Bright Minds',
      status: 'Closed',
    },
    {
      title: 'Trail Restoration Day',
      category: 'Environment',
      description:
        'Restore a beloved local trail with light brush clearing, trail marking, and native planting.',
      location: 'Lakeside Park — East Trail',
      mode: 'On-site',
      date: at(-15, 8),
      startTime: '08:00',
      endTime: '12:00',
      slots: 18,
      hours: 4,
      skills: ['Outdoor work', 'Landscaping'],
      organizer: 'Friends of Lakeside Park',
      status: 'Closed',
    },
    {
      title: 'Winter Coat Drive',
      category: 'Community',
      description:
        'Collect, sort, and organize donated winter coats for families preparing for the colder months.',
      location: 'Central Community Hall',
      mode: 'On-site',
      date: at(-32, 10),
      startTime: '10:00',
      endTime: '13:00',
      slots: 10,
      hours: 3,
      skills: ['Organizing', 'Customer service'],
      organizer: 'Neighbors United',
      status: 'Closed',
    },
  ]);

  const v = volunteers;
  const o = opportunities;

  const assignments = [
    {
      volunteer: v[0]._id,
      opportunity: o[1]._id,
      duty: 'Check-in lead and safety briefing',
      scheduledDate: o[1].date,
      scheduledHours: 3,
      status: 'Scheduled',
    },
    {
      volunteer: v[0]._id,
      opportunity: o[3]._id,
      duty: 'Raised-bed build team',
      scheduledDate: past(-20, 10),
      scheduledHours: 4,
      hoursLogged: 4,
      status: 'Completed',
      completedAt: past(-20, 14),
      notes: 'Led a team of four and stayed to help with cleanup.',
    },
    {
      volunteer: v[1]._id,
      opportunity: o[0]._id,
      duty: 'Ingredient prep and packing station',
      scheduledDate: o[0].date,
      scheduledHours: 3,
      status: 'Scheduled',
    },
    {
      volunteer: v[1]._id,
      opportunity: o[7]._id,
      duty: 'Warehouse sorting team',
      scheduledDate: past(-40, 9),
      scheduledHours: 3,
      hoursLogged: 3.5,
      status: 'Completed',
      completedAt: past(-40, 12),
    },
    {
      volunteer: v[1]._id,
      opportunity: o[9]._id,
      duty: 'Trail marking and brush clearing',
      scheduledDate: past(-15, 8),
      scheduledHours: 4,
      hoursLogged: 4,
      status: 'Completed',
      completedAt: past(-15, 12),
    },
    {
      volunteer: v[2]._id,
      opportunity: o[2]._id,
      duty: 'Reading circle facilitator',
      scheduledDate: o[2].date,
      scheduledHours: 2,
      status: 'Scheduled',
    },
    {
      volunteer: v[2]._id,
      opportunity: o[8]._id,
      duty: 'Craft kit assembly',
      scheduledDate: past(-5, 14),
      scheduledHours: 2.5,
      hoursLogged: 3,
      status: 'Completed',
      completedAt: past(-5, 17),
    },
    {
      volunteer: v[3]._id,
      opportunity: o[3]._id,
      duty: 'Compost and planting crew',
      scheduledDate: o[3].date,
      scheduledHours: 4,
      status: 'Scheduled',
    },
    {
      volunteer: v[3]._id,
      opportunity: o[6]._id,
      duty: 'Wellness activity guide',
      scheduledDate: o[6].date,
      scheduledHours: 4,
      status: 'Scheduled',
    },
    {
      volunteer: v[3]._id,
      opportunity: o[3]._id,
      duty: 'Raised-bed construction',
      scheduledDate: past(-55, 10),
      scheduledHours: 4,
      hoursLogged: 4,
      status: 'Completed',
      completedAt: past(-55, 14),
    },
    {
      volunteer: v[4]._id,
      opportunity: o[4]._id,
      duty: 'Device setup guide',
      scheduledDate: o[4].date,
      scheduledHours: 3,
      status: 'Scheduled',
    },
    {
      volunteer: v[4]._id,
      opportunity: o[0]._id,
      duty: 'Meal portioning team',
      scheduledDate: past(-70, 16),
      scheduledHours: 3,
      hoursLogged: 3,
      status: 'Completed',
      completedAt: past(-70, 19),
    },
    {
      volunteer: v[4]._id,
      opportunity: o[10]._id,
      duty: 'Coat sorting and sizing',
      scheduledDate: past(-32, 10),
      scheduledHours: 3,
      hoursLogged: 2.5,
      status: 'Completed',
      completedAt: past(-32, 12),
    },
    {
      volunteer: v[5]._id,
      opportunity: o[5]._id,
      duty: 'Dog walking and enrichment',
      scheduledDate: o[5].date,
      scheduledHours: 2,
      status: 'Scheduled',
    },
    {
      volunteer: v[5]._id,
      opportunity: o[9]._id,
      duty: 'Native planting crew',
      scheduledDate: past(-15, 8),
      scheduledHours: 4,
      hoursLogged: 4,
      status: 'Completed',
      completedAt: past(-15, 12),
    },
    {
      volunteer: v[5]._id,
      opportunity: o[7]._id,
      duty: 'Food box packing',
      scheduledDate: past(-85, 9),
      scheduledHours: 3,
      hoursLogged: 3,
      status: 'Completed',
      completedAt: past(-85, 12),
    },
    {
      volunteer: v[6]._id,
      opportunity: o[6]._id,
      duty: 'Family activity table host',
      scheduledDate: o[6].date,
      scheduledHours: 4,
      status: 'Scheduled',
    },
    {
      volunteer: v[6]._id,
      opportunity: o[2]._id,
      duty: 'Registration desk support',
      scheduledDate: past(-12, 15),
      scheduledHours: 2,
      hoursLogged: 2,
      status: 'Completed',
      completedAt: past(-12, 17),
    },
    {
      volunteer: v[7]._id,
      opportunity: o[1]._id,
      duty: 'Recycling station monitor',
      scheduledDate: o[1].date,
      scheduledHours: 3,
      status: 'Cancelled',
      notes: 'Cancelled by the volunteer due to a schedule conflict.',
    },
    {
      volunteer: v[7]._id,
      opportunity: o[10]._id,
      duty: 'Donation intake assistant',
      scheduledDate: past(-32, 10),
      scheduledHours: 3,
      hoursLogged: 3,
      status: 'Completed',
      completedAt: past(-32, 13),
    },
  ];

  await Assignment.create(assignments);
  console.log(
    `Seeded ${volunteers.length} volunteers, ${opportunities.length} opportunities, and ${assignments.length} assignments.`
  );
  return true;
}

module.exports = { seedDatabase };

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      const force = process.argv.includes('--force');
      await seedDatabase({ force });
      await mongoose.disconnect();
      process.exit(0);
    } catch (error) {
      console.error('Seed failed:', error);
      await mongoose.disconnect();
      process.exit(1);
    }
  })();
}
