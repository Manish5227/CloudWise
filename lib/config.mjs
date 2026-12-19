// ABES Cloud, Problem 2. Prices are fictional INR. Edit parameters here for the viva.
export const STUDENT = { roll_no: '2500320100687', problem: 2 }
export const SYSTEM = {
  target: 0.7,
  minimum: 1,
  delayHours: 1,
  days: 30,
  reservedDiscount: 0.4,
  storageGB: 2,
  transferGB: 5,
  vms: {
    small: { name: 'Small', cpu: 2, ram: 4, rate: 4, capacity: 100 },
    medium: { name: 'Medium', cpu: 4, ram: 8, rate: 8, capacity: 200 },
    large: { name: 'Large', cpu: 8, ram: 16, rate: 16, capacity: 400 },
  },
  paas: { rate: 6, capacity: 150 },
  saasPerUser: 150,
  onsite: { price: 240000, months: 36, upkeep: 3000, capacity: 400 },
}
export const PRESETS = [
  {
    name: 'College ERP',
    users: 100,
    storageGB: 120,
    dataOutGB: 240,
    size: 'small',
    osControl: false,
    onCampus: false,
    community: false,
    traffic: [
      19, 14, 9, 8, 10, 24, 55, 135, 260, 350, 410, 370, 275, 225, 315, 390, 350, 215, 145, 115, 90,
      70, 52, 31,
    ],
  },
  {
    name: 'Food delivery',
    users: 450,
    storageGB: 300,
    dataOutGB: 750,
    size: 'medium',
    osControl: false,
    onCampus: false,
    community: false,
    traffic: [
      65, 24, 23, 13, 18, 20, 65, 130, 210, 165, 155, 370, 630, 690, 470, 300, 200, 210, 410, 725,
      850, 720, 420, 185,
    ],
  },
  {
    name: 'Research lab',
    users: 80,
    storageGB: 500,
    dataOutGB: 60,
    size: 'large',
    osControl: true,
    onCampus: true,
    community: false,
    traffic: [
      80, 80, 100, 140, 80, 90, 80, 150, 300, 400, 630, 550, 420, 350, 500, 550, 570, 580, 370, 280,
      190, 150, 100, 90,
    ],
  },
  {
    name: 'Club website',
    users: 12,
    storageGB: 8,
    dataOutGB: 20,
    size: 'small',
    osControl: false,
    onCampus: false,
    community: false,
    traffic: [
      6, 4, 2, 1, 1, 1, 5, 8, 10, 22, 18, 16, 24, 25, 13, 12, 18, 40, 38, 29, 32, 29, 20, 14,
    ],
  },
]
export const LABELS = {
  demand: 'On-demand IaaS',
  reserved: 'Reserved IaaS',
  paas: 'PaaS',
  saas: 'SaaS',
  onsite: 'On-premise',
}
