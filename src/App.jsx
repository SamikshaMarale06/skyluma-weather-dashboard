import { useEffect, useRef, useState } from "react";
import {
  Home, CalendarDays, MapPin, ChartNoAxesColumn,
  Settings, Search, Bell, Sun, Moon, UserRound,
  CloudSun, CloudRain, CloudLightning, Cloud,
  Droplets, Wind, Thermometer, Eye, Plus,
  Umbrella, RefreshCw, LoaderCircle, AlertCircle,
  ChevronRight, LocateFixed, Trash2, ArrowLeft
} from "lucide-react";

const API_KEY = import.meta.env.VITE_WEATHER_API_KEY;

function WeatherIcon({ type, size = 28 }) {
  const t = (type || "").toLowerCase();

  if (t.includes("thunder"))
    return <CloudLightning size={size} className="text-violet-500" />;
  if (t.includes("rain") || t.includes("drizzle"))
    return <CloudRain size={size} className="text-blue-500" />;
  if (t.includes("clear"))
    return <Sun size={size} className="text-amber-500" />;
  if (t.includes("cloud"))
    return <CloudSun size={size} className="text-indigo-400" />;

  return <Cloud size={size} className="text-slate-400" />;
}

function Stat({ icon, title, value, subtitle }) {
  return (
    <div className="panel rounded-2xl p-4">
      <div className="flex items-center gap-2 text-violet-600">
        {icon}
        <span className="text-sm font-semibold main-text">{title}</span>
      </div>
      <h2 className="mt-4 text-2xl font-bold main-text">{value}</h2>
      <p className="mt-1 text-xs text-gray-400">{subtitle}</p>
    </div>
  );
}

export default function App() {
  const [city, setCity] = useState("Solapur");
  const [search, setSearch] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [hours, setHours] = useState([]);
  const [savedCities, setSavedCities] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dark, setDark] = useState(false);
  const [unit, setUnit] = useState("metric");
  const [activeNav, setActiveNav] = useState("Home");

  const searchRef = useRef(null);
  const requestRef = useRef(0);

  const tempUnit = unit === "metric" ? "°C" : "°F";
  const windUnit = unit === "metric" ? "km/h" : "mph";

  const windSpeed = (speed) =>
    (unit === "metric" ? speed * 3.6 : speed).toFixed(1);

  async function getWeather(name = city, selectedUnit = unit) {
    if (!API_KEY) {
      setError("Please add your OpenWeather API key in the .env file.");
      return;
    }

    if (!name.trim()) {
      setError("Please enter a city name.");
      return;
    }

    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");

    try {
      const q = encodeURIComponent(name.trim());

      const [currentResponse, forecastResponse] = await Promise.all([
        fetch(
          `https://api.openweathermap.org/data/2.5/weather?q=${q}&appid=${API_KEY}&units=${selectedUnit}`
        ),
        fetch(
          `https://api.openweathermap.org/data/2.5/forecast?q=${q}&appid=${API_KEY}&units=${selectedUnit}`
        )
      ]);

      const current = await currentResponse.json();
      const next = await forecastResponse.json();

      if (!currentResponse.ok) {
        if (currentResponse.status === 404)
          throw Error("City not found. Please check the spelling.");
        if (currentResponse.status === 401)
          throw Error("Invalid API key. Please check your OpenWeather key.");
        throw Error(current.message || "Unable to fetch weather.");
      }

      if (!forecastResponse.ok)
        throw Error(next.message || "Unable to fetch forecast.");

      if (requestId !== requestRef.current) return;

      setWeather(current);
      setForecast(next.list || []);
      setHours((next.list || []).slice(0, 6));
      setCity(current.name);
      setSearch("");
    } catch (err) {
      if (requestId === requestRef.current) {
        setError(err.message || "Something went wrong.");
      }
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }

  useEffect(() => {
    getWeather("Solapur", "metric");
  }, []);

  useEffect(() => {
    if (weather) getWeather(city, unit);
  }, [unit]);

  // Build daily forecast groups
  const daily = [];

  forecast.forEach((item) => {
    const date = new Date(item.dt * 1000).toLocaleDateString("en-IN", {
      timeZone: "UTC"
    });

    let group = daily.find((d) => d.date === date);

    if (!group) {
      group = {
        date,
        dt: item.dt,
        items: [],
        main: item.weather[0].main
      };
      daily.push(group);
    }

    group.items.push(item);
  });

  function getDayData(group) {
    return {
      high: Math.round(Math.max(...group.items.map((x) => x.main.temp_max))),
      low: Math.round(Math.min(...group.items.map((x) => x.main.temp_min))),
      temp: Math.round(group.items[0].main.temp)
    };
  }

  function navigate(label) {
    setActiveNav(label);
    setError("");
  }

  function saveCurrentCity() {
    if (!weather) return;

    const exists = savedCities.some(
      (item) => item.name.toLowerCase() === weather.name.toLowerCase()
    );

    if (!exists) {
      setSavedCities((previous) => [
        ...previous,
        {
          name: weather.name,
          country: weather.sys.country
        }
      ]);
    }
  }

  function removeCity(name) {
    setSavedCities((previous) =>
      previous.filter((item) => item.name !== name)
    );
  }

  const navItems = [
    [Home, "Home"],
    [CalendarDays, "Forecast"],
    [MapPin, "Locations"],
    [ChartNoAxesColumn, "Analytics"],
    [Settings, "Settings"]
  ];

  return (
    <div className={dark ? "dark" : ""}>
      <main className="dashboard min-h-screen p-3 sm:p-5 lg:p-7">
        <div className="mx-auto grid max-w-[1550px] gap-4 lg:grid-cols-[205px_1fr]">

          {/* SIDEBAR */}
          <aside className="sidebar hidden rounded-3xl p-6 text-white lg:flex lg:flex-col">
            <div className="mb-12">
              <CloudSun size={42} className="mb-3 text-purple-300" />
              <h1 className="text-2xl font-bold">Skyluma</h1>
              <p className="mt-1 text-xs text-indigo-200">
                Weather, beautifully told.
              </p>
            </div>

            <nav className="space-y-3">
              {navItems.map(([Icon, label]) => (
                <button
                  key={label}
                  onClick={() => navigate(label)}
                  aria-current={activeNav === label ? "page" : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl p-3 transition-all duration-200 ${
                    activeNav === label
                      ? "bg-violet-500 text-white shadow-lg"
                      : "text-indigo-200 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon size={20} />
                  <span className="text-sm font-medium">{label}</span>
                </button>
              ))}
            </nav>

            <div className="mt-auto rounded-2xl bg-white/10 p-4">
              <CloudSun size={32} className="mb-3 text-yellow-200" />
              <p className="font-semibold">A little sunshine</p>
              <p className="mt-1 text-xs text-indigo-200">
                Your day, at a glance.
              </p>
            </div>
          </aside>

          {/* MAIN CONTENT */}
          <section className="min-w-0">

            {/* TOPBAR */}
            <header className="panel mb-4 flex items-center gap-3 rounded-2xl p-3 sm:p-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  getWeather(search);
                }}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                <Search size={20} className="text-violet-500" />
                <input
                  ref={searchRef}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search city..."
                  className="w-full min-w-0 bg-transparent text-sm outline-none"
                  aria-label="Search city"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
                >
                  {loading ? "Loading..." : "Search"}
                </button>
              </form>

              <Bell size={19} className="text-violet-800 dark:text-white" />

              <button
                onClick={() => setDark((prev) => !prev)}
                aria-label="Toggle dark mode"
                className="rounded-full bg-violet-100 p-2 text-violet-700 dark:bg-violet-950 dark:text-white"
              >
                {dark ? <Sun size={18} /> : <Moon size={18} />}
              </button>

              <button
                onClick={() =>
                  setUnit((prev) => prev === "metric" ? "imperial" : "metric")
                }
                aria-label="Change temperature unit"
                className="rounded-xl bg-violet-100 px-3 py-2 text-xs font-bold text-violet-700 dark:bg-violet-950 dark:text-white"
              >
                {tempUnit}
              </button>

              <UserRound className="hidden text-violet-700 dark:text-white sm:block" />
            </header>

            {/* MOBILE NAVIGATION */}
            <nav className="panel mb-4 flex gap-2 overflow-x-auto rounded-2xl p-2 lg:hidden">
              {navItems.map(([Icon, label]) => (
                <button
                  key={label}
                  onClick={() => navigate(label)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                    activeNav === label
                      ? "bg-violet-600 text-white"
                      : "text-violet-700 dark:text-violet-200"
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </button>
              ))}
            </nav>

            {/* ERROR */}
            {error && (
              <div
                role="alert"
                className="mb-4 flex items-center gap-3 rounded-xl bg-red-100 p-4 text-sm text-red-700"
              >
                <AlertCircle size={20} />
                <span className="flex-1">{error}</span>
                <button onClick={() => getWeather(city)} aria-label="Retry">
                  <RefreshCw size={17} />
                </button>
              </div>
            )}

            {loading && !weather && (
              <div className="panel rounded-2xl p-10 text-center">
                <LoaderCircle className="mx-auto animate-spin text-violet-600" />
                <p className="mt-3 text-sm main-text">
                  Finding your weather...
                </p>
              </div>
            )}

            {/* HOME PAGE */}
            {activeNav === "Home" && weather && (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-bold main-text">Dashboard</h1>
                    <p className="mt-1 text-sm text-gray-400">
                      Here's your weather overview.
                    </p>
                  </div>
                  <button
                    onClick={() => getWeather(city)}
                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-xs font-semibold text-white"
                  >
                    <RefreshCw size={15} /> Refresh
                  </button>
                </div>

                <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
                  <div className="space-y-4">

                    {/* CURRENT WEATHER */}
                    <div className="grid gap-3 sm:grid-cols-[1fr_175px]">
                      <div className="panel rounded-3xl p-4">
                        <div className="mb-4 flex items-center justify-between">
                          <div>
                            <p className="text-xs text-gray-400">Current Location</p>
                            <h2 className="text-lg font-bold main-text">
                              {weather.name}, {weather.sys.country}
                            </h2>
                          </div>
                          <button
                            onClick={() => getWeather(city)}
                            aria-label="Refresh weather"
                            className="rounded-xl bg-violet-100 p-2 text-violet-600"
                          >
                            <LocateFixed size={19} />
                          </button>
                        </div>

                        <div className="hero relative min-h-[250px] overflow-hidden rounded-2xl p-5 text-white sm:p-6">
                          <div className="relative z-10 flex justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-3">
                                <WeatherIcon
                                  type={weather.weather[0].main}
                                  size={46}
                                />
                                <h1 className="text-5xl font-bold sm:text-6xl">
                                  {Math.round(weather.main.temp)}
                                  <span className="align-top text-2xl">{tempUnit}</span>
                                </h1>
                              </div>
                              <p className="mt-4 text-lg font-semibold capitalize">
                                {weather.weather[0].description}
                              </p>
                              <p className="mt-1 text-sm text-white/80">
                                Feels like {Math.round(weather.main.feels_like)}{tempUnit}
                              </p>
                              <p className="mt-3 text-sm text-white/90">
                                <Wind size={15} className="mr-1 inline" />
                                {windSpeed(weather.wind.speed)} {windUnit}
                              </p>
                            </div>

                            <div className="text-right text-xs text-white">
                              <p>{new Date().toLocaleDateString("en-IN")}</p>
                              <p className="mt-2">
                                {new Date().toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit"
                                })}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => navigate("Locations")}
                        className="panel flex min-h-[150px] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-violet-300 text-violet-700 transition hover:bg-violet-50 dark:text-violet-300"
                      >
                        <Plus size={34} />
                        <span className="mt-2 font-semibold">Add City</span>
                        <span className="mt-1 text-xs text-gray-400">
                          Search location
                        </span>
                      </button>
                    </div>

                    {/* HIGHLIGHTS */}
                    <section>
                      <h2 className="mb-3 text-lg font-bold main-text">
                        Today's Highlights
                      </h2>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <Stat
                          icon={<Thermometer />}
                          title="Temperature"
                          value={`${Math.round(weather.main.temp)}${tempUnit}`}
                          subtitle="Current temperature"
                        />
                        <Stat
                          icon={<Droplets />}
                          title="Humidity"
                          value={`${weather.main.humidity}%`}
                          subtitle="Relative humidity"
                        />
                        <Stat
                          icon={<Wind />}
                          title="Wind Speed"
                          value={`${windSpeed(weather.wind.speed)} ${windUnit}`}
                          subtitle="Current wind"
                        />
                        <Stat
                          icon={<Eye />}
                          title="Visibility"
                          value={`${(weather.visibility / 1000).toFixed(1)} km`}
                          subtitle="Viewing distance"
                        />
                      </div>
                    </section>

                    {/* TEMPERATURE TREND */}
                    <section className="panel rounded-3xl p-5">
                      <div className="mb-5 flex items-center justify-between">
                        <h2 className="font-bold main-text">Temperature Trend</h2>
                        <ChartNoAxesColumn className="text-violet-600" />
                      </div>

                      <div className="flex h-36 items-end justify-around gap-3">
                        {forecast.slice(0, 6).map((item) => {
                          const values = forecast.slice(0, 6).map((x) => x.main.temp);
                          const min = Math.min(...values);
                          const max = Math.max(...values);
                          const height = max === min
                            ? 55
                            : 25 + ((item.main.temp - min) / (max - min)) * 65;

                          return (
                            <div
                              key={item.dt}
                              className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                            >
                              <span className="text-xs font-semibold main-text">
                                {Math.round(item.main.temp)}°
                              </span>
                              <div
                                className="w-full rounded-t-xl bg-gradient-to-t from-violet-600 to-purple-300"
                                style={{ height: `${height}%` }}
                              />
                              <span className="text-[10px] text-gray-400">
                                {new Date(item.dt * 1000).toLocaleTimeString(
                                  [],
                                  { hour: "numeric", timeZone: "UTC" }
                                )}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  </div>

                  {/* RIGHT COLUMN */}
                  <aside className="space-y-4">
                    <section className="panel rounded-3xl p-5">
                      <div className="mb-5 flex items-center justify-between">
                        <h2 className="font-bold main-text">Chance of Rain</h2>
                        <Umbrella className="text-violet-600" />
                      </div>

                      <div className="space-y-5">
                        {hours.map((item) => {
                          const probability = Math.round((item.pop || 0) * 100);

                          return (
                            <div key={item.dt} className="flex items-center gap-3 text-xs">
                              <span className="w-12 text-gray-400">
                                {new Date(item.dt * 1000).toLocaleTimeString(
                                  [],
                                  {
                                    hour: "2-digit",
                                    hour12: true,
                                    timeZone: "UTC"
                                  }
                                )}
                              </span>
                              <div className="h-2 flex-1 rounded-full bg-violet-100 dark:bg-violet-950">
                                <div
                                  className="h-2 rounded-full bg-violet-600"
                                  style={{ width: `${probability}%` }}
                                />
                              </div>
                              <span className="w-8 text-right main-text">
                                {probability}%
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    <section className="panel rounded-3xl p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <h2 className="font-bold main-text">5 Days Forecast</h2>
                        <button
                          onClick={() => navigate("Forecast")}
                          className="text-xs font-semibold text-violet-600"
                        >
                          View all
                        </button>
                      </div>

                      <div className="divide-y divide-violet-100 dark:divide-violet-900">
                        {daily.slice(0, 5).map((day, i) => {
                          const values = getDayData(day);

                          return (
                            <div key={day.date} className="flex items-center gap-3 py-4">
                              <WeatherIcon type={day.main} size={28} />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold main-text">
                                  {i === 0
                                    ? "Today"
                                    : new Date(day.dt * 1000).toLocaleDateString(
                                        "en-IN",
                                        { weekday: "long" }
                                      )}
                                </p>
                                <p className="text-xs text-gray-400">{day.date}</p>
                              </div>
                              <p className="text-sm font-bold main-text">
                                {values.high}°
                                <span className="font-normal text-gray-400">
                                  {" "}/ {values.low}°
                                </span>
                              </p>
                              <ChevronRight size={16} className="text-violet-400" />
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    <section className="rounded-3xl bg-gradient-to-br from-indigo-950 to-violet-800 p-5 text-white">
                      <h2 className="font-bold">Weather Tip ✨</h2>
                      <p className="mt-3 text-sm leading-6 text-indigo-100">
                        {weather.weather[0].main.toLowerCase().includes("rain")
                          ? "Rain may affect your plans. Remember to carry an umbrella!"
                          : "Enjoy the day! Check your forecast before planning outdoor activities."}
                      </p>
                    </section>
                  </aside>
                </div>
              </>
            )}

            {/* FORECAST PAGE */}
            {activeNav === "Forecast" && weather && (
              <div className="space-y-4">
                <div>
                  <h1 className="text-2xl font-bold main-text">5 Days Forecast</h1>
                  <p className="mt-1 text-sm text-gray-400">
                    Weather predictions for {weather.name}.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {daily.slice(0, 5).map((day, index) => {
                    const values = getDayData(day);

                    return (
                      <div key={day.date} className="panel rounded-3xl p-5">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-bold main-text">
                              {index === 0
                                ? "Today"
                                : new Date(day.dt * 1000).toLocaleDateString(
                                    "en-IN",
                                    { weekday: "long" }
                                  )}
                            </p>
                            <p className="mt-1 text-xs text-gray-400">{day.date}</p>
                          </div>
                          <WeatherIcon type={day.main} size={42} />
                        </div>

                        <p className="mt-5 text-3xl font-bold main-text">
                          {values.temp}{tempUnit}
                        </p>
                        <p className="mt-1 text-sm capitalize text-gray-400">
                          {day.items[0].weather[0].description}
                        </p>

                        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-violet-100 pt-4 dark:border-violet-900">
                          <div>
                            <p className="text-xs text-gray-400">High</p>
                            <p className="mt-1 font-bold main-text">{values.high}°</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400">Low</p>
                            <p className="mt-1 font-bold main-text">{values.low}°</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400">Rain chance</p>
                            <p className="mt-1 font-bold main-text">
                              {Math.round(
                                Math.max(...day.items.map((x) => x.pop || 0)) * 100
                              )}%
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* LOCATIONS PAGE */}
            {activeNav === "Locations" && (
              <div className="space-y-4">
                <div>
                  <h1 className="text-2xl font-bold main-text">Your Locations</h1>
                  <p className="mt-1 text-sm text-gray-400">
                    Search for a city and save places you want to follow.
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    getWeather(search);
                  }}
                  className="panel flex items-center gap-3 rounded-2xl p-4"
                >
                  <Search className="text-violet-500" />
                  <input
                    ref={searchRef}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Enter city name..."
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none main-text"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Search
                  </button>
                </form>

                {weather && (
                  <div className="panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
                    <div className="flex items-center gap-3">
                      <WeatherIcon type={weather.weather[0].main} size={36} />
                      <div>
                        <p className="font-bold main-text">
                          {weather.name}, {weather.sys.country}
                        </p>
                        <p className="text-xs capitalize text-gray-400">
                          {weather.weather[0].description}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="text-xl font-bold main-text">
                        {Math.round(weather.main.temp)}{tempUnit}
                      </p>
                      <button
                        onClick={saveCurrentCity}
                        className="flex items-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-xs font-semibold text-white"
                      >
                        <Plus size={15} /> Save City
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <h2 className="mb-3 font-bold main-text">Saved Locations</h2>

                  {savedCities.length === 0 ? (
                    <div className="panel rounded-2xl p-8 text-center">
                      <MapPin size={34} className="mx-auto text-violet-500" />
                      <p className="mt-3 font-semibold main-text">
                        No saved locations yet
                      </p>
                      <p className="mt-1 text-sm text-gray-400">
                        Search for a city and select Save City.
                      </p>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {savedCities.map((item) => (
                        <div
                          key={item.name}
                          className="panel flex items-center justify-between rounded-2xl p-4"
                        >
                          <button
                            onClick={() => getWeather(item.name)}
                            className="flex min-w-0 items-center gap-3 text-left"
                          >
                            <MapPin className="shrink-0 text-violet-500" />
                            <div>
                              <p className="font-semibold main-text">{item.name}</p>
                              <p className="text-xs text-gray-400">{item.country}</p>
                            </div>
                          </button>
                          <button
                            onClick={() => removeCity(item.name)}
                            aria-label={`Remove ${item.name}`}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ANALYTICS PAGE */}
            {activeNav === "Analytics" && weather && (
              <div className="space-y-4">
                <div>
                  <h1 className="text-2xl font-bold main-text">Weather Analytics</h1>
                  <p className="mt-1 text-sm text-gray-400">
                    Weather statistics and temperature trends for {weather.name}.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Stat
                    icon={<Thermometer />}
                    title="Temperature"
                    value={`${Math.round(weather.main.temp)}${tempUnit}`}
                    subtitle="Current temperature"
                  />
                  <Stat
                    icon={<Droplets />}
                    title="Humidity"
                    value={`${weather.main.humidity}%`}
                    subtitle="Relative humidity"
                  />
                  <Stat
                    icon={<Wind />}
                    title="Wind"
                    value={`${windSpeed(weather.wind.speed)} ${windUnit}`}
                    subtitle="Current wind speed"
                  />
                  <Stat
                    icon={<Eye />}
                    title="Visibility"
                    value={`${(weather.visibility / 1000).toFixed(1)} km`}
                    subtitle="Viewing distance"
                  />
                </div>

                <section className="panel rounded-3xl p-5">
                  <h2 className="mb-5 font-bold main-text">
                    Upcoming Temperature Trend
                  </h2>
                  <div className="flex h-64 items-end justify-around gap-3">
                    {forecast.slice(0, 8).map((item) => {
                      const values = forecast.slice(0, 8).map((x) => x.main.temp);
                      const min = Math.min(...values);
                      const max = Math.max(...values);
                      const height = max === min
                        ? 55
                        : 25 + ((item.main.temp - min) / (max - min)) * 70;

                      return (
                        <div
                          key={item.dt}
                          className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                        >
                          <span className="text-xs font-semibold main-text">
                            {Math.round(item.main.temp)}°
                          </span>
                          <div
                            className="w-full rounded-t-xl bg-gradient-to-t from-violet-600 to-purple-300"
                            style={{ height: `${height}%` }}
                          />
                          <span className="text-[10px] text-gray-400">
                            {new Date(item.dt * 1000).toLocaleTimeString(
                              [],
                              { hour: "numeric", timeZone: "UTC" }
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="panel rounded-3xl p-5">
                  <h2 className="mb-4 font-bold main-text">Weather Conditions</h2>
                  <div className="flex items-center gap-4">
                    <WeatherIcon type={weather.weather[0].main} size={48} />
                    <div>
                      <p className="text-lg font-bold capitalize main-text">
                        {weather.weather[0].description}
                      </p>
                      <p className="text-sm text-gray-400">
                        Current conditions in {weather.name}
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* SETTINGS PAGE */}
            {activeNav === "Settings" && (
              <div className="space-y-4">
                <div>
                  <h1 className="text-2xl font-bold main-text">Settings</h1>
                  <p className="mt-1 text-sm text-gray-400">
                    Customize your Skyluma experience.
                  </p>
                </div>

                <section className="panel rounded-3xl p-5">
                  <h2 className="mb-5 font-bold main-text">Appearance</h2>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {dark
                        ? <Moon className="text-violet-500" />
                        : <Sun className="text-violet-500" />}
                      <div>
                        <p className="font-semibold main-text">Dark Mode</p>
                        <p className="text-xs text-gray-400">
                          Switch between light and dark appearance.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setDark((prev) => !prev)}
                      className={`relative h-7 w-12 rounded-full transition ${
                        dark ? "bg-violet-600" : "bg-gray-300"
                      }`}
                      aria-label="Toggle dark mode"
                    >
                      <span
                        className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                          dark ? "left-6" : "left-1"
                        }`}
                      />
                    </button>
                  </div>
                </section>

                <section className="panel rounded-3xl p-5">
                  <h2 className="mb-5 font-bold main-text">Temperature Units</h2>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setUnit("metric")}
                      className={`rounded-xl border p-4 text-left ${
                        unit === "metric"
                          ? "border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-200"
                          : "border-violet-100 main-text dark:border-violet-900"
                      }`}
                    >
                      <p className="text-xl font-bold">°C</p>
                      <p className="mt-1 text-xs">Celsius</p>
                    </button>
                    <button
                      onClick={() => setUnit("imperial")}
                      className={`rounded-xl border p-4 text-left ${
                        unit === "imperial"
                          ? "border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-200"
                          : "border-violet-100 main-text dark:border-violet-900"
                      }`}
                    >
                      <p className="text-xl font-bold">°F</p>
                      <p className="mt-1 text-xs">Fahrenheit</p>
                    </button>
                  </div>
                </section>

                <section className="panel rounded-3xl p-5">
                  <h2 className="font-bold main-text">About Skyluma</h2>
                  <p className="mt-2 text-sm leading-6 text-gray-400">
                    Skyluma brings current weather conditions, forecasts and
                    useful weather insights together in one place.
                  </p>
                  <p className="mt-3 text-xs text-gray-400">
                    Weather data powered by OpenWeather.
                  </p>
                </section>
              </div>
            )}

            {/* LOADING ON OTHER PAGES */}
            {loading && weather && (
              <p className="mt-3 text-xs text-violet-600">
                Updating weather data...
              </p>
            )}

            {/* FOOTER */}
            <footer className="mt-5 flex justify-between gap-2 text-xs text-gray-400">
              <span>Skyluma · Weather, beautifully told.</span>
              <span>Powered by OpenWeather</span>
            </footer>
          </section>
        </div>
      </main>
    </div>
  );
}
