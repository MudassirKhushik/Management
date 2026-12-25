// src/config/agency-data.ts
// Text shown on every agency's website.

export const SERVICES = [
  { icon: "package", title: "Umrah packages", body: "Visa, flights, hotels in Makkah and Madinah, and transfers, arranged as one plan." },
  { icon: "flight", title: "Air tickets", body: "Domestic and international tickets for individuals, families and groups." },
  { icon: "hotel", title: "Hotel booking", body: "Rooms chosen by budget, distance and group size, with a voucher for every stay." },
  { icon: "visa", title: "Visa assistance", body: "A clear list of the documents you need, checked before your application goes in." },
  { icon: "transport", title: "Transport", body: "Airport pickups, transfers between cities and ziyarat, by car, van or coach." },
  { icon: "group", title: "Family and group tours", body: "Itineraries built around your dates, your group and the pace you prefer." },
] as const;

export const FAQS = [
  { q: "How do I book a package?", a: "Open the package you like and send us your phone number and the number of travellers. We call you back, confirm the dates and price, and explain the next steps." },
  { q: "Does sending an inquiry cost anything?", a: "No. An inquiry is only a request for a call back. Nothing is booked and nothing is charged until you confirm with us." },
  { q: "Which documents do I need for an Umrah visa?", a: "Usually a passport valid for at least six months and a recent photo with a plain background. Other papers depend on your nationality and the rules at the time, so we send you the exact list before you apply." },
  { q: "How early should I book Umrah?", a: "Six to eight weeks ahead gives you the best choice of flights and hotels. For Ramadan and school holidays, book earlier because hotels near the Haram fill up first." },
  { q: "Can the package be changed for my family?", a: "Yes. Hotels, number of nights, room sharing and transport can all be adjusted. Tell us your group size and budget and we will price it for you." },
  { q: "How far are the hotels from the Haram?", a: "It depends on the package. We tell you the hotel names and walking distance before you confirm, so you can choose between price and distance." },
  { q: "Do you arrange travel for large groups?", a: "Yes. Groups get one contact person, rooms on the same booking and shared transport." },
  { q: "Can I pay in instalments?", a: "Ask us when you book. Airlines and hotels have their own payment dates, so the schedule depends on your package." },
  { q: "What if I need to cancel or change my dates?", a: "Tell us as early as you can. Refunds and change fees follow the rules of the airline, the hotel and the visa issued, and we explain them before you pay." },
  { q: "What will I receive before I travel?", a: "Your tickets, hotel and transport vouchers, and the contact numbers to call after you land." },
];
