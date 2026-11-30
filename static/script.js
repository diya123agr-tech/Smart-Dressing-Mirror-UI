function updateClock() {
    const now = new Date();

    // 1. Get the current time
    let hours = now.getHours();
    let minutes = now.getMinutes();
    let ampm = hours >= 12 ? 'PM' : 'AM';

    // Convert 24-hour time to 12-hour format
    hours = hours % 12;
    hours = hours ? hours : 12; // If hour is 0, make it 12

    // Add a leading zero to minutes if it's less than 10 (e.g., 9:05 instead of 9:5)
    minutes = minutes < 10 ? '0' + minutes : minutes;

    let timeString = hours + ':' + minutes + ' ' + ampm;

    // 2. Get the current date
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    let dateString = now.toLocaleDateString('en-US', options);

    // 3. Update the HTML elements
    document.getElementById('time').innerText = timeString;
    document.getElementById('date').innerText = dateString;
}

// Run the function immediately when the page loads
updateClock();

// Then, update the clock every 1000 milliseconds (1 second)
setInterval(updateClock, 1000);
// --- New AI Face Scanner Link ---
function checkFaceScanner() {
    fetch('/api/check_face')
        .then(response => response.json())
        .then(data => {
            document.getElementById('user-name').innerText = data.user;

            // Get the Student Hub element
            const studentHub = document.getElementById('student-hub');

            if (data.face_detected) {
                // UNLOCKED: Glowing Cyan text and reveal the Student Hub!
                document.getElementById('user-name').style.color = '#00e5ff';
                studentHub.classList.add('unlocked');
            } else {
                // LOCKED: Purple text and hide the Student Hub!
                document.getElementById('user-name').style.color = '#b088f9';
                studentHub.classList.remove('unlocked');
            }
        })
        .catch(error => console.error('AI connection error:', error));
}

// Tell the dashboard to check the AI scanner every 2 seconds
setInterval(checkFaceScanner, 2000);
// --- 1. EXACT LOCATION & FORECAST WEATHER LOGIC ---
// (Keep your WEATHER_ICONS dictionary right above this!)

function updateWeatherStudio() {
    // STEP 1: Ask the browser for exact GPS coordinates!
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(position => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            // STEP 2: Use a free reverse-geocoder to turn coordinates into a City Name
            fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`)
                .then(res => res.json())
                .then(geoData => {
                    const exactCity = geoData.city || geoData.locality || "Current Location";
                    fetchWeatherData(lat, lon, exactCity);
                }).catch(() => fetchWeatherData(lat, lon, "Current Location"));

        }, error => {
            console.warn("GPS Denied by user. Using default Rawang location.");
            fetchWeatherData(); // Uses Python's default Rawang coordinates
        });
    } else {
        fetchWeatherData();
    }
}

// STEP 3: Send the exact data to Python and build the UI
function fetchWeatherData(lat = '', lon = '', city = '') {
    let url = '/api/weather';
    if (lat && lon) {
        url += `?lat=${lat}&lon=${lon}&city=${encodeURIComponent(city)}`;
    }

    fetch(url)
        .then(response => response.json())
        .then(data => {
            // Update Current Weather
            document.getElementById('weather-city').innerText = data.city || "Rawang";
            document.getElementById('weather-day').innerText = data.day || "Today";
            document.getElementById('weather-temp').innerHTML = `${data.temp}<span style="font-size: 1.2rem; vertical-align: super;">°C</span>`;
            document.getElementById('weather-humidity').innerText = `${data.humidity}%`;
            document.getElementById('weather-wind').innerText = `${data.wind_speed} km/h`;

            const currentIcon = data.condition || 'Clear';
            document.getElementById('main-weather-icon').innerHTML = WEATHER_ICONS[currentIcon] || WEATHER_ICONS['Clear'];

            // Update 3-Day Forecast!
            if (data.forecast && data.forecast.length > 0) {
                let forecastHTML = '';
                data.forecast.forEach(day => {
                    let iconSVG = WEATHER_ICONS[day.condition] || WEATHER_ICONS['Clear'];
                    forecastHTML += `
                                <div style="display: flex; flex-direction: column; align-items: center;">
                                    <span style="color: #ccc; font-weight: bold;">${day.day}</span>
                                    <div style="width: 35px; height: 35px; margin: 5px 0;">${iconSVG}</div>
                                    <span style="color: white; font-weight: bold;">${day.max_temp}° <span style="color: #888; font-size: 0.8rem; margin-left: 2px;">${day.min_temp}°</span></span>
                                </div>
                            `;
                });
                document.getElementById('weather-forecast').innerHTML = forecastHTML;
            }
        })
        .catch(error => {
            document.getElementById('weather-city').innerText = "Offline";
        });
}

// Update the weather every 15 minutes (900,000 milliseconds)
// We don't want to spam the API every second!
setInterval(updateWeather, 900000);
// --- LIVE NEWS FETCHING & ANIMATION LOGIC ---
let currentNewsIndex = 0;
let newsArticles = [];
let newsInterval = null;

// --- LIVE NEWS SCROLLING TICKER LOGIC ---
function loadLiveNews() {
    const container = document.getElementById('fyp-news-box');
    if (!container) return;

    fetch('/api/news')
        .then(response => response.json())
        .then(data => {
            if (data && data.articles && data.articles.length > 0) {
                let tickerHTML = "";

                data.articles.forEach(article => {
                    const title = article.title ? article.title : "Headline Unavailable";
                    const source = (article.source && article.source.name) ? article.source.name : "Local News";

                    tickerHTML += `
                        <span style="margin-right: 40px;">
                            <span style="color: #00e5ff; font-weight: bold;">[${source}]</span> 
                            <span style="color: #ffffff; font-size: 1.2rem;">${title}</span>
                        </span>
                        <span style="color: rgba(0, 229, 255, 0.4); margin-right: 40px; font-size: 0.9rem;">◆</span>
                    `;
                });

                container.innerHTML = `<div class="news-ticker-content">${tickerHTML}</div>`;
            } else {
                container.innerHTML = '<div style="color: #ff4444; padding-left: 20px;">No headlines available.</div>';
            }
        })
        .catch(error => {
            console.error("News API Error:", error);
            container.innerHTML = '<div style="color: #ff4444; padding-left: 20px;">Connection lost. Check terminal.</div>';
        });
}

// Fire the function when the page loads
loadLiveNews();

