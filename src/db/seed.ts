import { db } from "@/db";
import { activities, customers, expenses, sales, services, targetLogs, targets, users } from "@/db/schema";
import { ensureOwnerContacts, ownerContacts } from "@/db/contacts";
import { hashPassword } from "@/lib/auth";
import { businessDate } from "@/lib/format";

function at(daysAgo: number, hour = 12, minute = 0) {
  const day = businessDate(new Date(Date.now() - daysAgo * 86400000));
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return new Date(`${day}T${hh}:${mm}:00+05:00`);
}

const demoServices = [
  ["svc-haircut", "Signature Haircut", "Hair", "Consultation, precision cut, wash and clean finish.", 500, 35],
  ["svc-beard", "Beard Trim & Shape", "Beard", "Clipper sculpting, razor edges and conditioning balm.", 300, 20],
  ["svc-combo", "Hair + Beard Combo", "Packages", "Our signature haircut paired with a complete beard shape-up.", 700, 50],
  ["svc-kids", "Kids Haircut", "Hair", "Patient, comfortable haircut for children under twelve.", 350, 25],
  ["svc-shave", "Royal Shave", "Beard", "Hot towel preparation, fresh-blade shave and cooling finish.", 400, 30],
  ["svc-facial", "Facial & Cleanup", "Skin", "Deep cleanse, gentle exfoliation, steam and hydrating mask.", 800, 45],
  ["svc-massage", "Head Massage", "Wellness", "Fifteen-minute pressure-point massage with premium hair oil.", 350, 20],
  ["svc-colour", "Hair Color", "Hair", "Ammonia-conscious colour application, rinse and blow dry.", 1200, 60],
  ["svc-mask", "Black Mask", "Skin", "Charcoal peel-off mask for deep cleansing and refreshed skin.", 600, 30],
  ["svc-groom", "Groom Package", "Packages", "Hair, beard, facial, black mask and head massage for the big day.", 2500, 120],
] as const;

const saleRows = [
  [0, 10, 0, 0, "cash", "completed", "Low fade as requested"],
  [0, 11, 1, 1, "cash", "completed", null],
  [0, 12, 2, 2, "easypaisa", "completed", "Regular monthly combo"],
  [0, 13, null, 4, "cash", "completed", "Walk-in customer"],
  [0, 14, 3, 3, "jazzcash", "pending", "Collect on next visit"],
  [0, 15, 4, 0, "cash", "completed", null],
  [0, 16, 5, 6, "cash", "completed", "Added ten extra minutes"],
  [0, 17, 6, 5, "easypaisa", "completed", null],
  [1, 10, 7, 2, "cash", "completed", null],
  [1, 11, 8, 4, "cash", "completed", "Fresh blade used"],
  [1, 12, 9, 7, "jazzcash", "completed", "Natural black shade"],
  [1, 14, 10, 0, "cash", "completed", null],
  [1, 15, 11, 8, "easypaisa", "completed", null],
  [1, 17, null, 1, "cash", "completed", "Walk-in beard trim"],
  [1, 18, 0, 0, "cash", "cancelled", "Customer rescheduled"],
  [2, 9, 2, 9, "easypaisa", "completed", "Trial groom session"],
  [2, 11, 4, 1, "cash", "completed", null],
  [2, 12, 6, 5, "cash", "completed", null],
  [2, 14, 1, 0, "jazzcash", "completed", null],
  [2, 16, 3, 3, "cash", "completed", "With Kamran"],
  [3, 10, 10, 2, "cash", "completed", "Father and son visit"],
  [3, 12, null, 0, "cash", "completed", "Walk-in"],
  [3, 13, 5, 6, "easypaisa", "completed", null],
  [3, 15, 8, 1, "cash", "completed", null],
  [3, 17, 7, 8, "jazzcash", "completed", null],
  [4, 10, 9, 0, "cash", "completed", null],
  [4, 11, 0, 2, "cash", "completed", null],
  [4, 14, 11, 5, "easypaisa", "completed", null],
  [4, 16, 4, 4, "cash", "completed", null],
  [5, 9, 6, 0, "cash", "completed", null],
  [5, 11, 2, 1, "jazzcash", "completed", null],
  [5, 13, 3, 0, "cash", "completed", null],
  [5, 15, 1, 5, "easypaisa", "completed", null],
  [6, 10, 7, 0, "cash", "completed", null],
  [6, 12, 10, 1, "cash", "completed", null],
  [6, 14, 8, 2, "jazzcash", "completed", null],
  [6, 16, null, 6, "cash", "completed", "Walk-in massage"],
] as const;

const expenseRows = [
  [0, "Towel laundry", "Supplies", 400, "Clean towels and neck strips"],
  [0, "Shop cleaning materials", "Maintenance", 250, "Floor cleaner and disinfectant"],
  [1, "Fresh razor blades", "Supplies", 950, "Two boxes of premium single blades"],
  [2, "Aftershave & talc restock", "Inventory", 1350, "Sensitive-skin balm and unscented talc"],
  [3, "Barber chair repair", "Maintenance", 1800, "Hydraulic pump service"],
  [4, "Tea & water for customers", "Hospitality", 300, "Weekly refreshments"],
  [5, "Hair colour tubes", "Inventory", 2200, "Natural black and dark brown"],
  [6, "Shop signage repair", "Maintenance", 700, "Replaced front LED tube"],
] as const;

export async function ensureSeed() {
  const existing = await db.select({ id: users.id }).from(users).limit(1);
  if (!existing.length) await seedWorkspace();
  await ensureOwnerContacts();
}

async function seedWorkspace() {
  await db.transaction(async (tx) => {
    await tx.insert(users).values({
      username: "admin",
      passwordHash: hashPassword("admin123"),
      displayName: "Ali Shan",
      salonName: "AJ Saloon",
      role: "admin",
    });
    await tx.insert(customers).values(ownerContacts.map((contact) => ({
      id: contact.id, name: contact.name, phone: contact.phone, notes: contact.notes, email: null, preferredService: null,
    })));
    await tx.insert(services).values(demoServices.map(([id, name, category, description, price, durationMinutes]) => ({
      id, name, category, description, price, durationMinutes, active: true,
    })));
    await tx.insert(targets).values([
      {
        id: "target-electricity",
        kind: "electricity",
        label: "Daily electricity charges",
        amount: 300,
        conditionText: "Reserve PKR 300 every open day for electricity charges before counting take-home profit. Record any shortfall and carry it forward.\nروزانہ بجلی کے چارجز کے لیے 300 روپے علیحدہ رکھیں، نفع گننے سے پہلے۔ اگر رقم پوری نہ ہو تو کمی نوٹ کریں اور اگلے دن لے جائیں۔",
        reminderTime: "21:30",
        active: true,
      },
      {
        id: "target-shop",
        kind: "shop",
        label: "Daily shop charges",
        amount: 1200,
        conditionText: "Set aside PKR 1,200 every open day for shop charges, including slow days. Confirm only when the cash is physically separated.\nروزانہ دکان کے چارجز کے لیے 1,200 روپے علیحدہ رکھیں، کم فروخت والے دن بھی۔ رقم علیحدہ ہونے کے بعد ہی مکمل نشان لگائیں۔",
        reminderTime: "21:45",
        active: true,
      },
    ]);
    if (process.env.SEED_DEMO_DATA === "true") {
      await tx.insert(sales).values(saleRows.map(([days, hour, customer, service, method, status, notes], index) => ({
        id: `sale-demo-${String(index + 1).padStart(3, "0")}`,
        invoiceNo: `AJ-DEMO-${String(index + 1).padStart(4, "0")}`,
        customerId: customer === null ? null : ownerContacts[customer]?.id ?? null,
        serviceId: demoServices[service][0],
        amount: demoServices[service][4],
        paymentMethod: method,
        status,
        soldAt: at(days, hour, (index * 7) % 50),
        notes,
      })));
      await tx.insert(expenses).values(expenseRows.map(([days, title, category, amount, notes], index) => ({
        id: `expense-demo-${index + 1}`,
        title, category, amount, notes, incurredAt: at(days, 20, 0),
      })));
      const logValues = [];
      for (let days = 7; days >= 1; days -= 1) {
        const date = businessDate(at(days, 21, 40));
        logValues.push({
          id: `log-electricity-${days}`,
          targetId: "target-electricity",
          businessDate: date,
          amountReserved: days === 4 ? 200 : 300,
          status: days === 4 ? "partial" : "reserved",
          note: days === 4 ? "PKR 100 shortfall carried forward. / 100 روپے کی کمی اگلے دن۔" : "Cash separated at closing. / بند کرتے وقت رقم علیحدہ کر دی۔",
        });
        logValues.push({
          id: `log-shop-${days}`,
          targetId: "target-shop",
          businessDate: date,
          amountReserved: 1200,
          status: "reserved",
          note: "Added to shop charges envelope. / دکان کے چارجز کے لفافے میں رکھ دی۔",
        });
      }
      await tx.insert(targetLogs).values(logValues);
    }
    await tx.insert(activities).values([
      { id: "activity-1", action: "created", entity: "system", detail: "AJ Saloon production workspace initialized." },
      { id: "activity-2", action: "created", entity: "targets", detail: "Daily electricity and shop charge reminders enabled." },
      { id: "activity-3", action: "created", entity: "services", detail: "Ten salon services added to the price list." },
      { id: "activity-4", action: "created", entity: "customers", detail: "Owner contact sheet imported into the customer directory." },
    ]);
  });
}
