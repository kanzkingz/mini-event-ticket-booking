const day = (n: number) => new Date(Date.now() + n * 86_400_000)

export const seedEvents = () => [
  {
    title: 'Bangkok Indie Night',
    description: 'Five local indie bands, one rooftop, one long night.',
    venue: 'Rooftop Stage, Bangkok',
    date: day(14),
    price: 890,
    totalSeats: 120,
  },
  {
    title: 'NestJS Meetup #12: Microservices',
    description: 'Talks on TCP, Redis Pub/Sub and event-driven design.',
    venue: 'Co-working Hub, Chiang Mai',
    date: day(21),
    price: 0,
    totalSeats: 60,
  },
  {
    title: 'Jazz by the River',
    description: 'An evening of jazz standards on the Chao Phraya.',
    venue: 'Riverside Lawn, Bangkok',
    date: day(30),
    price: 1500,
    totalSeats: 80,
  },
  {
    title: 'Last-Seat Stand-up (only 5 seats!)',
    description: 'A tiny comedy room: good for testing the sold-out flow.',
    venue: 'Small Room, Khon Kaen',
    date: day(7),
    price: 350,
    totalSeats: 5,
  },
]
