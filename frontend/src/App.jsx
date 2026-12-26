import Login from "./pages/Login";
import Register from "./pages/Register";
import ChatAssistant from "./components/ChatAssistant";
import CartDrawer from "./components/CartDrawer";
import { logoutUser } from "./services/authService";
import "./App.css";

import { useEffect, useMemo, useState } from "react";

import {
  ArrowRight,
  ArrowUpRight,
  Search,
  ShoppingBag,
  MapPin,
  Clock3,
  Star,
  Leaf,
  SlidersHorizontal,
  Plus,
  X,
  Sparkles,
  ChefHat,
  Menu,
  Heart,
  UtensilsCrossed,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";

import { getDishes } from "./services/dishService";
import { getRestaurants } from "./services/restaurantService";
import { addToCart, getCart } from "./services/cartService";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1800&q=85";

const FOOD_IMAGES = [
  "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=85",
];

const RESTAURANT_IMAGES = [
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=85",
];

const CATEGORIES = [
  { name: "All", symbol: "✳" },
  { name: "South Indian", symbol: "🥘" },
  { name: "Biryani", symbol: "🍚" },
  { name: "Chinese", symbol: "🥢" },
  { name: "North Indian", symbol: "🍛" },
  { name: "Italian", symbol: "🍝" },
];

const isTrue = (value) =>
  value === true || String(value).toLowerCase() === "true";

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;

function App() {
  // Homepage data
  const [dishes, setDishes] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search and filters
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeDiet, setActiveDiet] = useState("All");
  const [selectedCity, setSelectedCity] = useState("All");

  // Cart
  const [cartCount, setCartCount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [addingDish, setAddingDish] = useState("");

  // Genie assistant
  const [chatOpen, setChatOpen] = useState(false);

  // Notifications and navigation
  const [notice, setNotice] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authView, setAuthView] = useState(null);

  const token = localStorage.getItem("access_token");

  // Notification
  const showNotice = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2800);
  };

  // Sign out
  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (error) {
      console.error("Logout API error:", error);
    } finally {
      localStorage.removeItem("access_token");
      setCartCount(0);
      setCartOpen(false);
      showNotice("You have signed out successfully.");

      // Refresh the application to update authentication state
      window.location.reload();
    }
  };

  // Load homepage data
  useEffect(() => {
    loadHomepageData();
  }, []);

  const loadHomepageData = async () => {
    setLoading(true);
    setError("");

    try {
      const [dishResult, restaurantResult] = await Promise.all([
        getDishes(),
        getRestaurants(),
      ]);

      setDishes(dishResult.dishes || []);
      setRestaurants(restaurantResult.restaurants || []);

      if (localStorage.getItem("access_token")) {
        try {
          const cart = await getCart();

          setCartCount(Number(cart.total_items || cart.total_quantity || 0));
        } catch (cartError) {
          console.error("Cart loading error:", cartError);
          setCartCount(0);
        }
      } else {
        setCartCount(0);
      }
    } catch (err) {
      console.error("Homepage API error:", err);

      setError(
        "We couldn't load the menu right now. Please check that your backend is running.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Available cities
  const cities = useMemo(() => {
    return [
      "All",
      ...new Set(
        restaurants.map((restaurant) => restaurant.city).filter(Boolean),
      ),
    ];
  }, [restaurants]);

  // Restaurant filtering
  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((restaurant) => {
      const matchesSearch =
        !search ||
        restaurant.name?.toLowerCase().includes(search.toLowerCase()) ||
        restaurant.cuisine?.toLowerCase().includes(search.toLowerCase()) ||
        restaurant.city?.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        activeCategory === "All" ||
        restaurant.cuisine?.toLowerCase() === activeCategory.toLowerCase();

      const matchesCity =
        selectedCity === "All" || restaurant.city === selectedCity;

      return matchesSearch && matchesCategory && matchesCity;
    });
  }, [restaurants, search, activeCategory, selectedCity]);

  // Dish filtering
  const filteredDishes = useMemo(() => {
    return dishes.filter((dish) => {
      const matchesSearch =
        !search || dish.name?.toLowerCase().includes(search.toLowerCase());

      const matchesDiet =
        activeDiet === "All" ||
        dish.veg_type?.toLowerCase() === activeDiet.toLowerCase();

      const restaurant = restaurants.find(
        (item) => item.id === dish.restaurant_id,
      );

      const matchesCategory =
        activeCategory === "All" ||
        restaurant?.cuisine?.toLowerCase() === activeCategory.toLowerCase();

      return matchesSearch && matchesDiet && matchesCategory;
    });
  }, [dishes, restaurants, search, activeDiet, activeCategory]);

  // Add dish to cart
  const handleAddToCart = async (dish) => {
    if (!localStorage.getItem("access_token")) {
      showNotice("Please sign in to add items to your cart.");
      setAuthView("login");
      return;
    }

    try {
      setAddingDish(dish.id);

      const result = await addToCart(dish.id, 1);

      if (result.total_items !== undefined) {
        setCartCount(Number(result.total_items));
      } else if (result.total_quantity !== undefined) {
        setCartCount(Number(result.total_quantity));
      } else {
        // Reload actual cart count if API doesn't return a count
        const cart = await getCart();

        setCartCount(Number(cart.total_items || cart.total_quantity || 0));
      }

      showNotice(`${dish.name} added to your cart.`);
    } catch (err) {
      console.error("Add to cart error:", err);

      const detail = err.response?.data?.detail;

      showNotice(
        typeof detail === "string"
          ? detail
          : "Unable to add this item. Please try again.",
      );
    } finally {
      setAddingDish("");
    }
  };

  // Open cart
  const handleOpenCart = () => {
    if (!localStorage.getItem("access_token")) {
      showNotice("Please sign in to view your cart.");
      setAuthView("login");
      return;
    }

    setCartOpen(true);
  };

  // Scroll to menu
  const scrollToMenu = () => {
    document.getElementById("menu")?.scrollIntoView({
      behavior: "smooth",
    });

    setMobileMenuOpen(false);
  };

  // Scroll to restaurants
  const scrollToRestaurants = () => {
    document.getElementById("restaurants")?.scrollIntoView({
      behavior: "smooth",
    });

    setMobileMenuOpen(false);
  };

  // Authentication pages
  if (authView === "login") {
    return (
      <Login
        onBack={() => setAuthView(null)}
        onSwitch={() => setAuthView("register")}
        onSuccess={() => window.location.reload()}
      />
    );
  }

  if (authView === "register") {
    return (
      <Register
        onBack={() => setAuthView(null)}
        onSwitch={() => setAuthView("login")}
        onSuccess={() => window.location.reload()}
      />
    );
  }

  return (
    <div className="app-shell">
      {/* Announcement */}
      <div className="announcement-bar">
        <span>GOOD FOOD, GOOD MOOD.</span>
        <span className="announcement-divider">✳</span>
        <span>YOUR NEXT FAVOURITE MEAL IS HERE</span>
      </div>

      {/* Header */}
      <header className="site-header">
        <a className="brand" href="#home" aria-label="Twiggy Genie home">
          <span className="brand-mark">
            <Leaf size={23} strokeWidth={1.7} />
          </span>

          <span className="brand-name">
            twiggy<span>genie</span>
          </span>
        </a>

        <nav className={`main-nav ${mobileMenuOpen ? "nav-open" : ""}`}>
          <a href="#home" onClick={() => setMobileMenuOpen(false)}>
            Home
          </a>

          <a href="#restaurants" onClick={scrollToRestaurants}>
            Restaurants
          </a>

          <a href="#menu" onClick={scrollToMenu}>
            Explore food
          </a>

          <button
            className="nav-ai-link"
            onClick={() => {
              setChatOpen(true);
              setMobileMenuOpen(false);
            }}
          >
            <Sparkles size={15} /> Ask Genie
          </button>
        </nav>

        <div className="header-actions">
          {/* Cart button */}
          <button
            className="header-icon-button cart-button"
            onClick={handleOpenCart}
            aria-label="Open cart"
          >
            <ShoppingBag size={19} strokeWidth={1.8} />
            <span>Cart</span>

            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </button>

          {/* Authentication button */}
          {token ? (
            <button className="header-signin" onClick={handleLogout}>
              Sign out <ArrowUpRight size={15} />
            </button>
          ) : (
            <button
              className="header-signin"
              onClick={() => setAuthView("login")}
            >
              Sign in <ArrowUpRight size={15} />
            </button>
          )}

          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="hero-section" id="home">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" />A LITTLE MAGIC ON EVERY PLATE
            </div>

            <h1>
              Cravings
              <br />
              meet <em>their</em>
              <br />
              match<span className="heading-period">.</span>
            </h1>

            <p className="hero-description">
              Thoughtfully picked meals, lovely local kitchens, and a little
              help from AI. Your kind of food, just a click away.
            </p>

            <div className="hero-actions">
              <button className="primary-button" onClick={scrollToMenu}>
                Explore the menu <ArrowRight size={17} />
              </button>

              <button className="text-button" onClick={() => setChatOpen(true)}>
                <Sparkles size={16} /> Ask Genie
              </button>
            </div>

            <div className="hero-footnote">
              <div className="avatar-stack">
                <span>G</span>
                <span>F</span>
                <span>♡</span>
              </div>

              <p>
                Made for your cravings.
                <br />
                <strong>Served with a little extra love.</strong>
              </p>
            </div>
          </div>

          <div className="hero-visual">
            <img
              className="hero-image"
              src={HERO_IMAGE}
              alt="Freshly prepared food served beautifully"
            />

            <div className="hero-image-overlay" />

            <div className="hero-image-caption">
              <span className="caption-kicker">THE GOOD STUFF</span>
              <span>Fresh picks. Happy plates.</span>
            </div>

            <div className="hero-sticker">
              <span className="sticker-star">✳</span>
              <span>Made with</span>
              <strong>goodness</strong>
            </div>

            <div className="hero-photo-number">01 / 04</div>
          </div>
        </section>

        {/* Benefits */}
        <section className="benefit-strip">
          <div className="benefit-item">
            <Leaf size={20} />
            <div>
              <strong>Made for your taste</strong>
              <span>Find your kind of food</span>
            </div>
          </div>

          <div className="benefit-item">
            <ChefHat size={21} />
            <div>
              <strong>Local favourites</strong>
              <span>Discover kitchens nearby</span>
            </div>
          </div>

          <div className="benefit-item">
            <Sparkles size={20} />
            <div>
              <strong>A smarter food buddy</strong>
              <span>Meet your Genie assistant</span>
            </div>
          </div>

          <div className="benefit-item">
            <Heart size={20} />
            <div>
              <strong>Good food energy</strong>
              <span>Every meal, made special</span>
            </div>
          </div>
        </section>

        {/* Restaurants */}
        <section className="restaurant-section section-wrap" id="restaurants">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                THE NEIGHBOURHOOD TABLE
              </div>

              <h2>
                Good places.
                <br />
                <em>Great</em> plates.
              </h2>
            </div>

            <p className="section-description">
              Meet the kitchens making everyday meals feel like something worth
              looking forward to.
            </p>
          </div>

          <div className="discovery-toolbar">
            <div className="category-tabs">
              {CATEGORIES.map((category) => (
                <button
                  key={category.name}
                  className={activeCategory === category.name ? "active" : ""}
                  onClick={() => setActiveCategory(category.name)}
                >
                  <span>{category.symbol}</span>
                  {category.name}
                </button>
              ))}
            </div>

            <div className="city-select-wrap">
              <MapPin size={16} />

              <select
                value={selectedCity}
                onChange={(event) => setSelectedCity(event.target.value)}
                aria-label="Filter by city"
              >
                {cities.map((city) => (
                  <option value={city} key={city}>
                    {city === "All" ? "All cities" : city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingCards />
          ) : error ? (
            <ErrorMessage message={error} onRetry={loadHomepageData} />
          ) : filteredRestaurants.length === 0 ? (
            <EmptyState message="No restaurants match these filters yet." />
          ) : (
            <div className="restaurant-grid">
              {filteredRestaurants.slice(0, 8).map((restaurant, index) => (
                <motion.article
                  className="restaurant-card"
                  key={restaurant.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.35,
                    delay: (index % 4) * 0.06,
                  }}
                >
                  <div className="restaurant-image-wrap">
                    <img
                      src={RESTAURANT_IMAGES[index % RESTAURANT_IMAGES.length]}
                      alt={`${restaurant.name} restaurant`}
                      loading="lazy"
                    />

                    <span className="restaurant-cuisine">
                      {restaurant.cuisine || "Local kitchen"}
                    </span>

                    <button
                      className="image-heart"
                      aria-label="Save restaurant"
                      onClick={() =>
                        showNotice("Restaurant favourites coming soon.")
                      }
                    >
                      <Heart size={17} />
                    </button>
                  </div>

                  <div className="restaurant-card-content">
                    <div className="restaurant-title-row">
                      <h3>{restaurant.name}</h3>

                      <span className="rating">
                        <Star size={13} fill="currentColor" />
                        {Number(restaurant.rating || 0).toFixed(1)}
                      </span>
                    </div>

                    <p className="restaurant-description">
                      {restaurant.description ||
                        `${restaurant.cuisine || "Delicious"} favourites in ${restaurant.city || "your city"}.`}
                    </p>

                    <div className="restaurant-meta">
                      <span>
                        <MapPin size={13} /> {restaurant.city}
                      </span>

                      <span>
                        <Clock3 size={13} />{" "}
                        {restaurant.open_hours || "Hours vary"}
                      </span>

                      <span
                        className={
                          isTrue(restaurant.is_open)
                            ? "open-status"
                            : "closed-status"
                        }
                      >
                        {isTrue(restaurant.is_open) ? "Open" : "Closed"}
                      </span>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </section>

        {/* Genie banner */}
        <section className="genie-banner">
          <div className="genie-banner-decoration">✳</div>

          <div className="genie-banner-copy">
            <div className="eyebrow light-eyebrow">
              <span className="eyebrow-line" />
              YOUR PERSONAL FOOD COMPANION
            </div>

            <h2>
              Not sure what
              <br />
              you're <em>craving?</em>
            </h2>

            <p>
              Tell Genie your mood, your budget, or what's in your fridge. Let's
              find your next favourite bite.
            </p>

            <button className="light-button" onClick={() => setChatOpen(true)}>
              Chat with Genie <ArrowUpRight size={17} />
            </button>
          </div>

          <div className="genie-banner-visual">
            <div className="genie-orbit orbit-one" />
            <div className="genie-orbit orbit-two" />

            <div className="genie-center">
              <Sparkles size={54} strokeWidth={1.1} />
            </div>

            <span className="orbit-label label-one">YOUR TASTE</span>
            <span className="orbit-label label-two">YOUR BUDGET</span>
            <span className="orbit-label label-three">YOUR MOOD</span>
          </div>
        </section>

        {/* Menu */}
        <section className="menu-section section-wrap" id="menu">
          <div className="section-heading menu-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                SOMETHING DELICIOUS AWAITS
              </div>

              <h2>
                The menu
                <br />
                <em>edit.</em>
              </h2>
            </div>

            <p className="section-description">
              A handpicked look at the good things cooking in our kitchens. Find
              something you'll love.
            </p>
          </div>

          <div className="menu-controls">
            <div className="search-box">
              <Search size={18} />

              <input
                type="search"
                placeholder="Search dishes, flavours..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              {search && (
                <button
                  className="clear-search"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="diet-filters">
              <SlidersHorizontal size={16} />

              {["All", "veg", "non-veg"].map((diet) => (
                <button
                  key={diet}
                  className={activeDiet === diet ? "selected" : ""}
                  onClick={() => setActiveDiet(diet)}
                >
                  {diet === "All"
                    ? "Everything"
                    : diet === "veg"
                      ? "Vegetarian"
                      : "Non-veg"}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <LoadingCards />
          ) : error ? (
            <ErrorMessage message={error} onRetry={loadHomepageData} />
          ) : filteredDishes.length === 0 ? (
            <EmptyState message="No dishes found. Try another search or filter." />
          ) : (
            <>
              <div className="menu-result-line">
                <span>
                  Showing <strong>{filteredDishes.length}</strong> delicious
                  finds
                </span>

                <span>Freshly picked for you ✳</span>
              </div>

              <div className="food-grid">
                {filteredDishes.slice(0, 12).map((dish, index) => {
                  const restaurant = restaurants.find(
                    (item) => item.id === dish.restaurant_id,
                  );

                  return (
                    <motion.article
                      className="food-card"
                      key={dish.id}
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{
                        duration: 0.35,
                        delay: (index % 4) * 0.05,
                      }}
                    >
                      <div className="food-image-wrap">
                        <img
                          src={FOOD_IMAGES[index % FOOD_IMAGES.length]}
                          alt={dish.name}
                          loading="lazy"
                        />

                        <span className="food-diet-tag">
                          <span
                            className={
                              dish.veg_type?.toLowerCase() === "veg"
                                ? "veg-dot"
                                : "nonveg-dot"
                            }
                          />

                          {dish.veg_type || "Dish"}
                        </span>

                        <span className="food-rating">
                          <Star size={12} fill="currentColor" />
                          {Number(dish.rating || 0).toFixed(1)}
                        </span>
                      </div>

                      <div className="food-card-content">
                        <div className="food-card-title">
                          <h3>{dish.name}</h3>

                          <span className="food-price">
                            {money(dish.price)}
                          </span>
                        </div>

                        <p className="food-restaurant-name">
                          {restaurant?.name || "Twiggy kitchen"}
                        </p>

                        <div className="food-card-footer">
                          <span>
                            <Clock3 size={13} />
                            {dish.prep_minutes || "—"} min
                          </span>

                          <span>
                            <ChefHat size={14} />
                            Spice {dish.spice_level ?? "—"}/5
                          </span>

                          <button
                            className="add-food-button"
                            onClick={() => handleAddToCart(dish)}
                            disabled={addingDish === dish.id}
                            aria-label={`Add ${dish.name} to cart`}
                          >
                            {addingDish === dish.id ? (
                              <span className="button-loader" />
                            ) : (
                              <Plus size={17} />
                            )}
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </>
          )}

          <div className="menu-bottom">
            <span>GOOD THINGS TAKE GOOD INGREDIENTS.</span>

            <button
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior: "smooth",
                })
              }
            >
              Back to top <ArrowUpRight size={15} />
            </button>
          </div>
        </section>

        {/* Closing section */}
        <section className="closing-section">
          <div className="closing-image">
            <img
              src="https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1200&q=85"
              alt="Fresh ingredients and colourful food"
              loading="lazy"
            />
          </div>

          <div className="closing-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" />A BETTER WAY TO EAT
            </div>

            <h2>
              Eat well.
              <br />
              Feel <em>wonderful.</em>
            </h2>

            <p>
              From everyday comfort food to something a little adventurous,
              there's always a good reason to gather around the table.
            </p>

            <button className="primary-button" onClick={scrollToMenu}>
              Find your next meal <ArrowRight size={17} />
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand-column">
            <a className="brand footer-brand" href="#home">
              <span className="brand-mark">
                <Leaf size={23} />
              </span>

              <span className="brand-name">
                twiggy<span>genie</span>
              </span>
            </a>

            <p>
              Good food has a way of making everything better. We're here to
              help you find it.
            </p>
          </div>

          <div className="footer-links">
            <div>
              <h4>EXPLORE</h4>
              <a href="#restaurants">Restaurants</a>
              <a href="#menu">Our menu</a>

              <button onClick={() => setChatOpen(true)}>Ask Genie</button>
            </div>

            <div>
              <h4>THE DETAILS</h4>
              <a href="#home">About Twiggy</a>
              <a href="#home">Contact</a>
              <a href="#home">Help &amp; support</a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Twiggy Genie. Made with care.
          </span>

          <span>GOOD FOOD. GOOD MOOD. ALWAYS.</span>
        </div>
      </footer>

      {/* REAL CART DRAWER */}
      {cartOpen && token && (
        <CartDrawer
          onClose={() => setCartOpen(false)}
          onContinue={() => {
            setCartOpen(false);
            scrollToMenu();
          }}
          onCartChange={(count) => setCartCount(count)}
        />
      )}

      {/* GENIE CHAT ASSISTANT */}
      <ChatAssistant chatOpen={chatOpen} setChatOpen={setChatOpen} />

      {/* Notifications */}
      <AnimatePresence>
        {notice && (
          <motion.div
            className="toast-message"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
          >
            <span>✳</span> {notice}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Loading cards
function LoadingCards() {
  return (
    <div className="restaurant-grid">
      {[1, 2, 3, 4].map((item) => (
        <div className="skeleton-card" key={item}>
          <div className="skeleton-image" />
          <div className="skeleton-line" />
          <div className="skeleton-line short" />
        </div>
      ))}
    </div>
  );
}

// Empty state
function EmptyState({ message }) {
  return (
    <div className="empty-state">
      <UtensilsCrossed size={28} />
      <p>{message}</p>
    </div>
  );
}

// Error state
function ErrorMessage({ message, onRetry }) {
  return (
    <div className="error-state">
      <p>{message}</p>
      <button onClick={onRetry}>Try again</button>
    </div>
  );
}

export default App;
