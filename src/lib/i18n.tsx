"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

export type Locale = "en" | "am";

const en: Record<string, string> = {
  home: "Home", about: "About", ceremony: "Coffee Ceremony", shop: "Order Coffee",
  story: "Our Story", contact: "Contact", login: "Login", register: "Register",
  account: "My Account", admin: "Admin Dashboard", logout: "Sign out", cart: "Cart",
  bookCeremony: "Book a Ceremony", orderCoffee: "Order Ethiopian Coffee",
  addToCart: "Add to Cart", buyNow: "Buy Now", viewAll: "View all",
  search: "Search", all: "All", featured: "Featured", from: "From",
  subtotal: "Subtotal", deliveryFee: "Delivery fee", discount: "Discount",
  total: "Total", checkout: "Checkout", placeOrder: "Place Order",
  submit: "Submit", cancel: "Cancel", save: "Save", delete: "Delete", edit: "Edit",
  close: "Close", loading: "Loading…", guests: "guests", duration: "Duration",
  minutes: "min", reviews: "Reviews", writeReview: "Write a review",
  phone: "Phone number", email: "Email", address: "Address", notes: "Order notes",
  status: "Status", date: "Date", time: "Time", location: "Event location",
  eventType: "Event type", quantity: "Quantity", weight: "Weight / Size",
  roast: "Roast level", grind: "Grinding preference", size: "Size",
  inStock: "In stock", outOfStock: "Out of stock", favorites: "Favorites",
  heroTag: "እንኳን ደህና መጡ · Welcome to Habesha Buna",
  heroTitle: "The Spirit of Ethiopian Coffee, in Your Home",
  heroSub: "Book an authentic Jebena Buna ceremony for your gatherings — or order freshly roasted Ethiopian coffee, delivered to your door.",
  ourServices: "Two Ways to Enjoy Buna",
  serviceCeremony: "Traditional Coffee Ceremony",
  serviceCeremonyDesc: "Our attendants bring the full ceremony to your venue — roasting, jebena brewing, incense, and three rounds of blessing.",
  serviceShop: "Ethiopian Coffee Shop",
  serviceShopDesc: "Single-origin beans roasted to order, traditional equipment, kolo and gift boxes — delivered across Addis Ababa.",
  featuredProducts: "Featured Coffee & Goods",
  popularPackages: "Popular Ceremony Packages",
  howItWorks: "How the Ceremony Works",
  theThreeRounds: "The Three Rounds",
  cultureTitle: "More Than a Drink — A Living Heritage",
  testimonials: "What Our Customers Say",
  contactUs: "Visit or Call Us",
  emptyCart: "Your cart is empty", browseProducts: "Browse products",
  bookNow: "Book this package", perExtraGuest: "per extra guest",
  upTo: "up to", includes: "What's included", optionalServices: "Optional services & decorations",
  specialInstructions: "Special instructions", priceSummary: "Price summary",
  submitBooking: "Submit Booking Request", myOrders: "My Orders", myBookings: "My Bookings",
  myAddresses: "Addresses", profile: "Profile", overview: "Overview",
  deliveryAddress: "Delivery address", paymentMethod: "Payment method",
  promoCode: "Promo code", apply: "Apply", orderSummary: "Order summary",
  searchProducts: "Search coffee, equipment, snacks…", sortBy: "Sort by",
  newest: "Newest", priceLow: "Price: low to high", priceHigh: "Price: high to low",
  noResults: "Nothing found. Try a different search.",
  workingHours: "Working hours", sendMessage: "Send us a message",
  name: "Full name", password: "Password", confirmPassword: "Confirm password",
  signIn: "Sign in", createAccount: "Create account", forgotPassword: "Forgot password?",
  resetPassword: "Reset password", welcomeBack: "Welcome back",
  joinUs: "Join the Buna family", trackOrder: "Track order", trackBooking: "Track booking",
  cancelOrder: "Cancel order", cancelBooking: "Cancel booking",
  addAddress: "Add address", free: "Free", paid: "Paid", pending: "Pending",
  notifications: "Notifications", noNotifications: "No notifications yet",
  markAllRead: "Mark all read", viewDetails: "View details",
  guestLabel: "Number of guests", selectPackage: "Select a package",
  bookingPolicy: "Free cancellation up to 48 hours before your event.",
  addedToCart: "Added to cart", orderPlaced: "Order placed successfully!",
  bookingPlaced: "Booking request submitted!",
};

const am: Record<string, string> = {
  home: "መነሻ", about: "ስለ እኛ", ceremony: "የቡና ሥነ ሥርዓት", shop: "ቡና ይዘዙ",
  story: "ታሪካችን", contact: "አግኙን", login: "ግባ", register: "ተመዝገብ",
  account: "መለያዬ", admin: "የአስተዳዳሪ ፓነል", logout: "ውጣ", cart: "ጋሪ",
  bookCeremony: "ሥነ ሥርዓት ይያዙ", orderCoffee: "የኢትዮጵያ ቡና ይዘዙ",
  addToCart: "ወደ ጋሪ ጨምር", buyNow: "አሁን ይግዙ", viewAll: "ሁሉንም ይመልከቱ",
  search: "ፈልግ", all: "ሁሉም", featured: "ተመራጭ", from: "ከ",
  subtotal: "ንዑስ ድምር", deliveryFee: "የማድረሻ ክፍያ", discount: "ቅናሽ",
  total: "ጠቅላላ", checkout: "ክፍያ", placeOrder: "ትዕዛዝ ያስገቡ",
  submit: "አስገባ", cancel: "ሰርዝ", save: "አስቀምጥ", delete: "አጥፋ", edit: "አስተካክል",
  close: "ዝጋ", loading: "በመጫን ላይ…", guests: "እንግዶች", duration: "ቆይታ",
  minutes: "ደቂቃ", reviews: "አስተያየቶች", writeReview: "አስተያየት ይጻፉ",
  phone: "ስልክ ቁጥር", email: "ኢሜይል", address: "አድራሻ", notes: "ተጨማሪ መልእክት",
  status: "ሁኔታ", date: "ቀን", time: "ሰዓት", location: "የዝግጅት ቦታ",
  eventType: "የዝግጅት ዓይነት", quantity: "ብዛት", weight: "ክብደት / መጠን",
  roast: "የጥብስ ደረጃ", grind: "የፍጨት ምርጫ", size: "መጠን",
  inStock: "በክምችት አለ", outOfStock: "አልቋል", favorites: "የምወዳቸው",
  heroTag: "እንኳን ደህና መጡ · ወደ ሐበሻ ቡና",
  heroTitle: "የኢትዮጵያ ቡና መንፈስ፣ በቤትዎ",
  heroSub: "ለስብሰባዎት ባህላዊ የጀበና ቡና ሥነ ሥርዓት ይያዙ — ወይም ትኩስ የተጠበሰ የኢትዮጵያ ቡና እስከ በርዎ ይዘዙ።",
  ourServices: "ቡናን ለማስደሰት ሁለት መንገዶች",
  serviceCeremony: "ባህላዊ የቡና ሥነ ሥርዓት",
  serviceCeremonyDesc: "አገልጋዮቻችን ሙሉ ሥነ ሥርዓቱን ወደ ቦታዎ ያመጣሉ — ጥብስ፣ የጀበና ፍላት፣ ዕጣን እና ሦስቱ ዙሮች።",
  serviceShop: "የኢትዮጵያ ቡና ሱቅ",
  serviceShopDesc: "በትዕዛዝ የተጠበሰ ቡና፣ ባህላዊ መሣሪያዎች፣ ቆሎ እና የስጦታ ሳጥኖች — በአዲስ አበባ ይደርሳል።",
  featuredProducts: "ተመራጭ ቡና እና ዕቃዎች",
  popularPackages: "ተወዳጅ የሥነ ሥርዓት ጥቅሎች",
  howItWorks: "ሥነ ሥርዓቱ እንዴት ይከናወናል",
  theThreeRounds: "ሦስቱ ዙሮች",
  cultureTitle: "ከመጠጥ በላይ — ሕያው ቅርስ",
  testimonials: "ደንበኞቻችን ምን ይላሉ",
  contactUs: "ይጎብኙን ወይም ይደውሉ",
  emptyCart: "ጋሪዎ ባዶ ነው", browseProducts: "ምርቶችን ይመልከቱ",
  bookNow: "ይህን ጥቅል ይያዙ", perExtraGuest: "ለተጨማሪ እንግዳ",
  upTo: "እስከ", includes: "የተካተቱ አገልግሎቶች", optionalServices: "ተጨማሪ አገልግሎቶች እና ጌጦች",
  specialInstructions: "ልዩ መመሪያዎች", priceSummary: "የዋጋ ማጠቃለያ",
  submitBooking: "የቦታ ማስያዣ ጥያቄ አስገባ", myOrders: "ትዕዛዞቼ", myBookings: "ቦታ ማስያዣዎቼ",
  myAddresses: "አድራሻዎች", profile: "መገለጫ", overview: "ማጠቃለያ",
  deliveryAddress: "የማድረሻ አድራሻ", paymentMethod: "የክፍያ ዘዴ",
  promoCode: "የቅናሽ ኮድ", apply: "ተግብር", orderSummary: "የትዕዛዝ ማጠቃለያ",
  searchProducts: "ቡና፣ መሣሪያ፣ ቆሎ ይፈልጉ…", sortBy: "ደርድር በ",
  newest: "አዲስ", priceLow: "ዋጋ፡ ከዝቅተኛ", priceHigh: "ዋጋ፡ ከከፍተኛ",
  noResults: "ምንም አልተገኘም። ሌላ ፍለጋ ይሞክሩ።",
  workingHours: "የሥራ ሰዓቶች", sendMessage: "መልእክት ይላኩልን",
  name: "ሙሉ ስም", password: "የይለፍ ቃል", confirmPassword: "የይለፍ ቃል ያረጋግጡ",
  signIn: "ግባ", createAccount: "መለያ ይፍጠሩ", forgotPassword: "የይለፍ ቃል ረሱ?",
  resetPassword: "የይለፍ ቃል ዳግም አስጀምር", welcomeBack: "እንኳን ተመለሱ",
  joinUs: "የቡና ቤተሰብ ይቀላቀሉ", trackOrder: "ትዕዛዝ ይከታተሉ", trackBooking: "ማስያዣ ይከታተሉ",
  cancelOrder: "ትዕዛዝ ሰርዝ", cancelBooking: "ማስያዣ ሰርዝ",
  addAddress: "አድራሻ ጨምር", free: "ነፃ", paid: "ተከፍሏል", pending: "በመጠባበቅ",
  notifications: "ማሳወቂያዎች", noNotifications: "እስካሁን ማሳወቂያ የለም",
  markAllRead: "ሁሉንም እንደተነበበ ምልክት አድርግ", viewDetails: "ዝርዝር ይመልከቱ",
  guestLabel: "የእንግዶች ብዛት", selectPackage: "ጥቅል ይምረጡ",
  bookingPolicy: "ከዝግጅትዎ 48 ሰዓት በፊት በነፃ መሰረዝ ይችላሉ።",
  addedToCart: "ወደ ጋሪ ተጨምሯል", orderPlaced: "ትዕዛዝ በተሳካ ሁኔታ ተልኳል!",
  bookingPlaced: "የማስያዣ ጥያቄ ቀርቧል!",
};

const dicts: Record<Locale, Record<string, string>> = { en, am };

const LocaleCtx = createContext<{
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string) => string;
  pick: (enVal: string, amVal?: string) => string;
}>({ locale: "en", setLocale: () => {}, t: (k) => k, pick: (e) => e });

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  useEffect(() => {
    const stored = localStorage.getItem("hb_locale") as Locale | null;
    if (stored === "am" || stored === "en") setLocaleState(stored);
  }, []);
  const setLocale = (l: Locale) => {
    setLocaleState(l);
    localStorage.setItem("hb_locale", l);
  };
  const t = (key: string) => dicts[locale][key] ?? en[key] ?? key;
  const pick = (enVal: string, amVal?: string) =>
    locale === "am" && amVal ? amVal : enVal;
  return (
    <LocaleCtx.Provider value={{ locale, setLocale, t, pick }}>
      {children}
    </LocaleCtx.Provider>
  );
}

export const useLocale = () => useContext(LocaleCtx);