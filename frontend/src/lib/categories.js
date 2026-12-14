// Mirror of backend/data/categories.js (display fields only), so service tiles
// render instantly without waiting for the network. Keep the two in sync.
import {
  Wrench, Zap, Hammer, Paintbrush, BrickWall, Flame, Sparkles, Home, ChefHat, Flower2,
  Car, Bike, Truck, Settings, Wheat, HardHat,
} from "lucide-react";

export const CATEGORIES = [
  { key: "plumber", name: "Plumber", nameHi: "प्लंबर", Icon: Wrench, color: "#0ea5e9", description: "Taps, leaks, pipes, tanks, bathroom fittings", skills: ["Leak repair", "Tap fitting", "Pipe fitting", "Water tank", "Bathroom fitting", "Drain cleaning"] },
  { key: "electrician", name: "Electrician", nameHi: "इलेक्ट्रीशियन", Icon: Zap, color: "#f59e0b", description: "Wiring, switches, fans, lights, inverter", skills: ["House wiring", "Switch board", "Fan installation", "Light fitting", "Inverter", "MCB / fuse"] },
  { key: "carpenter", name: "Carpenter", nameHi: "बढ़ई", Icon: Hammer, color: "#b45309", description: "Furniture, doors, windows, wood repair", skills: ["Furniture repair", "Door fitting", "Window repair", "Modular kitchen", "Bed / cupboard", "Polish"] },
  { key: "painter", name: "Painter", nameHi: "पेंटर", Icon: Paintbrush, color: "#ec4899", description: "Wall painting, putty, polish, waterproofing", skills: ["Interior painting", "Exterior painting", "Putty", "Texture", "Waterproofing", "Wood polish"] },
  { key: "mason", name: "Mason & Construction", nameHi: "मिस्त्री / निर्माण", Icon: BrickWall, color: "#78716c", description: "Brick work, plaster, tiles, construction helpers", skills: ["Brick work", "Plaster", "Tile fitting", "Flooring", "Concrete", "Construction helper"] },
  { key: "welder", name: "Welder", nameHi: "वेल्डर", Icon: Flame, color: "#ef4444", description: "Gates, grills, metal fabrication", skills: ["Gate welding", "Grill work", "Fabrication", "Shed / roofing", "Arc welding"] },
  { key: "cleaning", name: "Cleaning", nameHi: "सफ़ाई", Icon: Sparkles, color: "#14b8a6", description: "Home, office, deep cleaning, bathroom, kitchen", skills: ["Deep cleaning", "Bathroom cleaning", "Kitchen cleaning", "Office cleaning", "Sofa cleaning", "Floor scrubbing"] },
  { key: "domestic", name: "Domestic Help", nameHi: "घरेलू सहायक", Icon: Home, color: "#8b5cf6", description: "Housekeeping, utensils, laundry, caretaking", skills: ["Housekeeping", "Utensils", "Laundry", "Elderly care", "Baby care", "Ironing"] },
  { key: "cook", name: "Cook", nameHi: "रसोइया", Icon: ChefHat, color: "#f97316", description: "Home cooking, party / event cooking, tiffin", skills: ["North Indian", "South Indian", "Party cooking", "Tiffin", "Baking"] },
  { key: "gardener", name: "Gardener", nameHi: "माली", Icon: Flower2, color: "#22c55e", description: "Garden care, plants, lawn, trimming", skills: ["Lawn mowing", "Plant care", "Trimming", "Potting", "Kitchen garden"] },
  { key: "driver", name: "Driver", nameHi: "ड्राइवर", Icon: Car, color: "#3b82f6", description: "Car driver, outstation trips, daily driver", skills: ["Car driving", "Outstation", "Daily driver", "Tempo / mini truck", "Two-wheeler"] },
  { key: "delivery", name: "Delivery", nameHi: "डिलीवरी", Icon: Bike, color: "#06b6d4", description: "Parcel delivery, errands, local pickup & drop", skills: ["Parcel delivery", "Errands", "Pickup & drop", "Bike delivery"] },
  { key: "movers", name: "Movers & Helpers", nameHi: "सामान शिफ्टिंग", Icon: Truck, color: "#a855f7", description: "House shifting, loading, unloading, packing", skills: ["Loading / unloading", "Packing", "Furniture moving", "House shifting"] },
  { key: "repair", name: "Appliance Repair", nameHi: "मरम्मत / मैकेनिक", Icon: Settings, color: "#64748b", description: "AC, fridge, washing machine, RO, TV, mobile", skills: ["AC service", "Fridge repair", "Washing machine", "RO / water purifier", "TV repair", "Mobile repair"] },
  { key: "farm", name: "Farm Work", nameHi: "खेती का काम", Icon: Wheat, color: "#84cc16", description: "Harvesting, sowing, field labour, dairy", skills: ["Harvesting", "Sowing", "Field labour", "Dairy / cattle", "Tractor"] },
  { key: "labour", name: "General Labour", nameHi: "मज़दूर / हेल्पर", Icon: HardHat, color: "#eab308", description: "Daily wage helpers, lifting, site & shop helpers", skills: ["Lifting", "Site helper", "Shop helper", "Event setup", "Digging"] },
];

export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));
export const catName = (key, lang) => (CAT[key] ? (lang === "hi" ? CAT[key].nameHi : CAT[key].name) : key);

export const LANGUAGES = ["Hindi", "English", "Marathi", "Bengali", "Tamil", "Telugu", "Kannada", "Malayalam", "Gujarati", "Punjabi", "Urdu", "Odia", "Bhojpuri", "Rajasthani"];
