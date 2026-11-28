import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers, sales, targets, targetLogs, users } from "@/db/schema";

export type OwnerContact = {
  id: string;
  name: string;
  phone: string;
  notes: string;
};

// Transcribed from the owner's contact sheet. Two handwritten labels were not
// fully legible, so those records keep the phone number and an edit reminder.
export const ownerContacts: OwnerContact[] = [
  { id: "contact-01", name: "Urdu name — please confirm", phone: "0300-5013569", notes: "Sheet #1. The handwritten Urdu name was not fully legible. Phone is recorded exactly; please edit the spelling." },
  { id: "contact-02", name: "Naeem Bloch", phone: "0348-1399468", notes: "Sheet #2. Imported from the owner contact list." },
  { id: "contact-03", name: "Swiss Care", phone: "0307-4290701", notes: "Sheet #3. Business contact imported from the owner contact list." },
  { id: "contact-04", name: "Soheib", phone: "0315-4132455", notes: "Sheet #4. Same name as sheet #5; identified by this phone number." },
  { id: "contact-05", name: "Soheib", phone: "0313-4766269", notes: "Sheet #5. Same name as sheet #4; identified by this phone number." },
  { id: "contact-06", name: "Waris", phone: "0304-4728179", notes: "Sheet #6. The extra handwritten note beside Waris was unclear. Please confirm it." },
  { id: "contact-07", name: "Khalid", phone: "0304-9272418", notes: "Sheet #7. Imported from the owner contact list." },
  { id: "contact-08", name: "Hamza", phone: "0304-5989166", notes: "Sheet #8. Same name as sheet #11; identified by this phone number." },
  { id: "contact-09", name: "Naseem Sahib", phone: "0300-4241567", notes: "Sheet #9. Imported from the owner contact list." },
  { id: "contact-10", name: "Waleed Shoqeit", phone: "0301-4846078", notes: "Sheet #10. Spelling kept as written on the contact sheet." },
  { id: "contact-11", name: "Hamza", phone: "0307-1023022", notes: "Sheet #11. Same name as sheet #8; identified by this phone number." },
  { id: "contact-12", name: "Ali", phone: "0315-5840414", notes: "Sheet #12. Imported from the owner contact list." },
  { id: "contact-13", name: "Akil", phone: "0305-4671557", notes: "Sheet #13. Spelling kept as written on the contact sheet." },
  { id: "contact-14", name: "Asif JAM", phone: "0300-3175539", notes: "Sheet #14. Imported from the owner contact list." },
  { id: "contact-15", name: "Atif", phone: "0322-4886136", notes: "Sheet #15. Imported from the owner contact list." },
  { id: "contact-16", name: "Hassan (Property)", phone: "0325-7119526", notes: "Sheet #16. Property contact from the owner list." },
  { id: "contact-17", name: "Naeem (Chicken)", phone: "0300-4775617", notes: "Sheet #17. Business contact from the owner list." },
  { id: "contact-18", name: "Hussain", phone: "0301-4713241", notes: "Sheet #18. Imported from the owner contact list." },
  { id: "contact-19", name: "Abdur Rehman", phone: "0321-8417227", notes: "Sheet #19. Imported from the owner contact list." },
  { id: "contact-20", name: "Imran", phone: "0305-5539555", notes: "Sheet #20. Imported from the owner contact list." },
  { id: "contact-21", name: "Nadeem Bhai", phone: "0323-8434820", notes: "Sheet #21. Imported from the owner contact list." },
  { id: "contact-22", name: "Inspector Inzamam", phone: "0304-7168096", notes: "Sheet #22. Imported from the owner contact list." },
  { id: "contact-23", name: "Haroon", phone: "0308-4149971", notes: "Sheet #23. Imported from the owner contact list." },
  { id: "contact-24", name: "Suheil", phone: "0326-9483872", notes: "Sheet #24. Spelling kept as written on the contact sheet." },
  { id: "contact-25", name: "Basheer Sabvi", phone: "0321-6001614", notes: "Sheet #25. Spelling kept as written; different number from Basheer Sabri." },
  { id: "contact-26", name: "Basheer Sabri", phone: "0302-4402537", notes: "Sheet #26. Spelling kept as written; different number from Basheer Sabvi." },
  { id: "contact-27", name: "Jamoor", phone: "0314-5300529", notes: "Sheet #27. Spelling kept as written on the contact sheet." },
  { id: "contact-28", name: "Salman", phone: "0313-4415094", notes: "Sheet #28. Imported from the owner contact list." },
  { id: "contact-29", name: "Usman", phone: "0324-4495592", notes: "Sheet #29. One of three Usman entries; identified by this phone number." },
  { id: "contact-30", name: "Haji Hotel", phone: "0346-0160082", notes: "Sheet #30. Business contact from the owner list." },
  { id: "contact-31", name: "Tahir Brothers", phone: "0303-0444604", notes: "Sheet #31. Business contact from the owner list." },
  { id: "contact-32", name: "Usman", phone: "0343-2290510", notes: "Sheet #32. One of three Usman entries; identified by this phone number." },
  { id: "contact-33", name: "Shabbir Bhai", phone: "0304-4262383", notes: "Sheet #33. Imported from the owner contact list." },
  { id: "contact-34", name: "Ali Zaman Bhai", phone: "0303-8603745", notes: "Sheet #34. Imported from the owner contact list." },
  { id: "contact-35", name: "Yousaf Bhai", phone: "0310-4734713", notes: "Sheet #35. Imported from the owner contact list." },
  { id: "contact-36", name: "Usman Bhai", phone: "0370-4018070", notes: "Sheet #36. Imported from the owner contact list." },
  { id: "contact-37", name: "Shan Bhai", phone: "0311-4173373", notes: "Sheet #37. Imported from the owner contact list." },
];

const demoCustomerIds = ["cus-ahmed", "cus-bilal", "cus-usman", "cus-hamza", "cus-ali", "cus-danish", "cus-fahad", "cus-saad", "cus-imran", "cus-talha", "cus-kamran", "cus-zain"];
const demoToContact: Record<string, string> = {
  "cus-ahmed": "contact-12",
  "cus-bilal": "contact-07",
  "cus-usman": "contact-29",
  "cus-hamza": "contact-08",
  "cus-ali": "contact-34",
  "cus-danish": "contact-18",
  "cus-fahad": "contact-15",
  "cus-saad": "contact-19",
  "cus-imran": "contact-20",
  "cus-talha": "contact-28",
  "cus-kamran": "contact-11",
  "cus-zain": "contact-04",
};

export async function ensureOwnerContacts() {
  await db.insert(customers).values(ownerContacts.map((contact) => ({
    id: contact.id,
    name: contact.name,
    phone: contact.phone,
    email: null,
    notes: contact.notes,
    preferredService: null,
  }))).onConflictDoUpdate({
    target: customers.id,
    set: {
      name: sql`excluded.name`,
      phone: sql`excluded.phone`,
      notes: sql`case when ${customers.notes} is null or ${customers.notes} like 'Sheet #%' then excluded.notes else ${customers.notes} end`,
      updatedAt: new Date(),
    },
  });

  for (const [from, to] of Object.entries(demoToContact)) {
    await db.update(sales).set({ customerId: to, updatedAt: new Date() }).where(sql`${sales.customerId} = ${from}`);
  }
  await db.delete(customers).where(inArray(customers.id, demoCustomerIds));
  await db.execute(sql`update activities set detail = 'Salon workspace is ready.' where detail like 'Demo %'`);
  await db.execute(sql`update sales set invoice_no = replace(invoice_no, 'AJ-DEMO-', 'AJ-') where invoice_no like 'AJ-DEMO-%'`);
  await db.update(users).set({ displayName: "Ali Shan", updatedAt: new Date() }).where(eq(users.displayName, "AJ Saloon Owner"));
  await db.update(targets).set({
    label: "Daily electricity charges",
    amount: 300,
    conditionText: "Reserve PKR 300 every open day for electricity charges before counting take-home profit. Record any shortfall and carry it forward.\nروزانہ بجلی کے چارجز کے لیے 300 روپے علیحدہ رکھیں، نفع گننے سے پہلے۔ اگر رقم پوری نہ ہو تو کمی نوٹ کریں اور اگلے دن لے جائیں۔",
    updatedAt: new Date(),
  }).where(and(eq(targets.kind, "electricity"), eq(targets.amount, 1200)));
  await db.update(targets).set({
    label: "Daily shop charges",
    amount: 1200,
    conditionText: "Set aside PKR 1,200 every open day for shop charges, including slow days. Confirm only when the cash is physically separated.\nروزانہ دکان کے چارجز کے لیے 1,200 روپے علیحدہ رکھیں، کم فروخت والے دن بھی۔ رقم علیحدہ ہونے کے بعد ہی مکمل نشان لگائیں۔",
    updatedAt: new Date(),
  }).where(and(eq(targets.kind, "shop"), eq(targets.amount, 300)));
  await db.update(targetLogs).set({ amountReserved: 300, updatedAt: new Date() }).where(and(eq(targetLogs.status, "reserved"), sql`${targetLogs.id} like 'log-electricity-%'`));
  await db.update(targetLogs).set({ amountReserved: 200, note: "PKR 100 shortfall carried forward. / 100 روپے کی کمی اگلے دن۔", updatedAt: new Date() }).where(and(eq(targetLogs.status, "partial"), sql`${targetLogs.id} like 'log-electricity-%'`));
  await db.update(targetLogs).set({ amountReserved: 1200, note: "Added to shop charges envelope. / دکان کے چارجز کے لفافے میں رکھ دی۔", updatedAt: new Date() }).where(and(eq(targetLogs.status, "reserved"), sql`${targetLogs.id} like 'log-shop-%'`));
}
