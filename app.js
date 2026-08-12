// Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('Service Worker registrado com sucesso:', reg.scope))
      .catch(err => console.error('Erro ao registrar Service Worker:', err));
  });
}

// Elements Selection
const welcomeScreen = document.getElementById('welcome-screen');
const loadingOverlay = document.getElementById('loading-overlay');
const dashboardScreen = document.getElementById('dashboard-screen');
const loadingText = document.getElementById('loading-text');

const discoverBtn = document.getElementById('discover-btn');
const refreshBtn = document.getElementById('refresh-btn');
const backBtn = document.getElementById('back-btn');

// Data Elements
const cityNameEl = document.getElementById('city-name');
const currentDateEl = document.getElementById('current-date');
const currentTimeEl = document.getElementById('current-time');

// Weather Elements
const weatherTempEl = document.getElementById('weather-temp');
const weatherIconContainer = document.getElementById('weather-icon-container');
const weatherDescEl = document.getElementById('weather-desc');
const tempMinEl = document.getElementById('temp-min');
const tempMaxEl = document.getElementById('temp-max');
const weatherHumidityEl = document.getElementById('weather-humidity');
const weatherWindEl = document.getElementById('weather-wind');

// Traffic Elements
const trafficGeneralBadge = document.getElementById('traffic-general-badge');
const trafficSummaryEl = document.getElementById('traffic-summary');
const trafficRoutesEl = document.getElementById('traffic-routes');

// News Elements
const newsListEl = document.getElementById('news-list');

// Clock Interval ID
let clockIntervalId = null;

// Default Coords (São Paulo, BR) if Geolocation fails
const DEFAULT_LAT = -23.5505;
const DEFAULT_LON = -46.6333;

// Weather codes mapping to Portuguese description and Lucide icon
const weatherMap = {
  0: { desc: 'Céu limpo', icon: 'sun' },
  1: { desc: 'Principalmente limpo', icon: 'cloud-sun' },
  2: { desc: 'Parcialmente nublado', icon: 'cloud-sun' },
  3: { desc: 'Encoberto', icon: 'cloud' },
  45: { desc: 'Nevoeiro', icon: 'cloud-fog' },
  48: { desc: 'Nevoeiro com depósito de geada', icon: 'cloud-fog' },
  51: { desc: 'Garoa leve', icon: 'cloud-drizzle' },
  53: { desc: 'Garoa moderada', icon: 'cloud-drizzle' },
  55: { desc: 'Garoa densa', icon: 'cloud-drizzle' },
  56: { desc: 'Garoa congelante leve', icon: 'cloud-snow' },
  57: { desc: 'Garoa congelante densa', icon: 'cloud-snow' },
  61: { desc: 'Chuva fraca', icon: 'cloud-rain' },
  63: { desc: 'Chuva moderada', icon: 'cloud-rain' },
  65: { desc: 'Chuva forte', icon: 'cloud-rain' },
  66: { desc: 'Chuva congelante leve', icon: 'cloud-snow' },
  67: { desc: 'Chuva congelante forte', icon: 'cloud-snow' },
  71: { desc: 'Queda de neve leve', icon: 'cloud-snow' },
  73: { desc: 'Queda de neve moderada', icon: 'cloud-snow' },
  75: { desc: 'Queda de neve forte', icon: 'cloud-snow' },
  77: { desc: 'Granizo', icon: 'cloud-hail' },
  80: { desc: 'Pancadas de chuva leve', icon: 'cloud-rain-wind' },
  81: { desc: 'Pancadas de chuva moderada', icon: 'cloud-rain-wind' },
  82: { desc: 'Pancadas de chuva violentas', icon: 'cloud-rain-wind' },
  85: { desc: 'Pancadas de neve leves', icon: 'cloud-snow' },
  86: { desc: 'Pancadas de neve fortes', icon: 'cloud-snow' },
  95: { desc: 'Tempestade leve ou moderada', icon: 'cloud-lightning' },
  96: { desc: 'Tempestade com granizo leve', icon: 'cloud-lightning' },
  99: { desc: 'Tempestade com granizo forte', icon: 'cloud-lightning' },
};

// Start Clock
function startClock() {
  if (clockIntervalId) clearInterval(clockIntervalId);
  
  updateClockTime();
  clockIntervalId = setInterval(updateClockTime, 1000);
}

function updateClockTime() {
  const now = new Date();
  currentTimeEl.textContent = now.toLocaleTimeString('pt-BR');
  
  // Format date: "Terça-feira, 11 de Agosto de 2026"
  const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  let formattedDate = now.toLocaleDateString('pt-BR', options);
  // Capitalize first letter
  formattedDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);
  currentDateEl.textContent = formattedDate;
}

// Stop Clock
function stopClock() {
  if (clockIntervalId) {
    clearInterval(clockIntervalId);
    clockIntervalId = null;
  }
}

// Event Listeners
discoverBtn.addEventListener('click', () => {
  loadCityData();
});

refreshBtn.addEventListener('click', () => {
  loadCityData(true);
});

backBtn.addEventListener('click', () => {
  stopClock();
  dashboardScreen.classList.remove('active-screen');
  dashboardScreen.classList.add('hidden');
  welcomeScreen.classList.remove('hidden');
  welcomeScreen.classList.add('active-screen');
});

// Load Data Orchestrator
async function loadCityData(isRefresh = false) {
  // Show Loading Overlay
  loadingOverlay.classList.remove('hidden');
  if (isRefresh) {
    loadingText.textContent = "Atualizando dados da cidade...";
  } else {
    loadingText.textContent = "Obtendo sua geolocalização...";
  }

  try {
    const coords = await getCoordinates();
    loadingText.textContent = "Mapeando sua cidade...";
    const cityInfo = await fetchCityName(coords.lat, coords.lon);
    
    loadingText.textContent = "Buscando previsão do tempo...";
    const weatherData = await fetchWeather(coords.lat, coords.lon);

    loadingText.textContent = "Carregando trânsito e notícias...";
    // Simulate slight delay for loading visual feedback
    await new Promise(resolve => setTimeout(resolve, 800));

    // Populate Dashboard
    updateDashboardUI(cityInfo, weatherData, coords);
    
    // Hide loading & Transition screen
    loadingOverlay.classList.add('hidden');
    welcomeScreen.classList.remove('active-screen');
    welcomeScreen.classList.add('hidden');
    dashboardScreen.classList.remove('hidden');
    dashboardScreen.classList.add('active-screen');
    
    // Start local clock
    startClock();
    
    // Re-render lucide icons dynamically injected
    lucide.createIcons();
  } catch (error) {
    console.error("Erro no carregamento de dados:", error);
    alert("Não foi possível carregar todas as informações em tempo real. Usaremos dados de simulação locais.");
    
    // Fallback display
    const fallbackCity = { city: "São Paulo", state: "São Paulo", country: "Brasil" };
    const fallbackWeather = {
      temp: 22,
      min: 15,
      max: 27,
      desc: "Parcialmente nublado",
      icon: "cloud-sun",
      humidity: 65,
      wind: 12
    };
    
    updateDashboardUI(fallbackCity, fallbackWeather, { lat: DEFAULT_LAT, lon: DEFAULT_LON });
    
    loadingOverlay.classList.add('hidden');
    welcomeScreen.classList.remove('active-screen');
    welcomeScreen.classList.add('hidden');
    dashboardScreen.classList.remove('hidden');
    dashboardScreen.classList.add('active-screen');
    
    startClock();
    lucide.createIcons();
  }
}

// Get Geolocation
function getCoordinates() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      console.warn("Geolocalização não suportada pelo navegador.");
      resolve({ lat: DEFAULT_LAT, lon: DEFAULT_LON });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude
        });
      },
      (error) => {
        console.warn("Erro de geolocalização / Permissão negada:", error.message);
        // Resolve default coordinates
        resolve({ lat: DEFAULT_LAT, lon: DEFAULT_LON });
      },
      { timeout: 8000 }
    );
  });
}

// Reverse Geocoding
async function fetchCityName(lat, lon) {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`, {
      headers: {
        'Accept-Language': 'pt-BR,pt;q=0.9'
      }
    });
    if (!response.ok) throw new Error("Falha ao consultar reverse geocoding");
    const data = await response.json();
    
    const address = data.address || {};
    const city = address.city || address.town || address.village || address.municipality || address.suburb || "Cidade Desconhecida";
    const state = address.state || "";
    const country = address.country || "Brasil";

    return { city, state, country };
  } catch (error) {
    console.error("Erro na geocodificação:", error);
    return { city: "São Paulo", state: "São Paulo", country: "Brasil" };
  }
}

// Fetch Weather
async function fetchWeather(lat, lon) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,relative_humidity_2m_max&timezone=auto`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Erro ao buscar clima");
    const data = await response.json();
    
    const current = data.current_weather || {};
    const daily = data.daily || {};
    
    const code = current.weathercode;
    const weatherInfo = weatherMap[code] || { desc: 'Instável', icon: 'cloud-drizzle' };
    
    // Relative humidity - check if current or daily max is available
    const humidity = daily.relative_humidity_2m_max ? daily.relative_humidity_2m_max[0] : 68;

    return {
      temp: Math.round(current.temperature),
      min: daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[0]) : Math.round(current.temperature - 5),
      max: daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[0]) : Math.round(current.temperature + 5),
      desc: weatherInfo.desc,
      icon: weatherInfo.icon,
      humidity: humidity,
      wind: Math.round(current.windspeed)
    };
  } catch (error) {
    console.error("Erro ao buscar dados do tempo:", error);
    return {
      temp: 23,
      min: 16,
      max: 28,
      desc: "Sol com algumas nuvens",
      icon: "cloud-sun",
      humidity: 60,
      wind: 10
    };
  }
}

// Generate Dashboard Content (Weather, Traffic, News)
function updateDashboardUI(cityInfo, weatherData, coords) {
  // 1. Location Header
  const displayLocation = cityInfo.state ? `${cityInfo.city}, ${cityInfo.state}` : `${cityInfo.city}, ${cityInfo.country}`;
  cityNameEl.textContent = displayLocation;

  // 2. Weather Card
  weatherTempEl.textContent = `${weatherData.temp}°C`;
  weatherDescEl.textContent = weatherData.desc;
  tempMinEl.textContent = `${weatherData.min}°`;
  tempMaxEl.textContent = `${weatherData.max}°`;
  weatherHumidityEl.textContent = `${weatherData.humidity}%`;
  weatherWindEl.textContent = `${weatherData.wind} km/h`;

  // Render weather big icon
  weatherIconContainer.innerHTML = `<i data-lucide="${weatherData.icon}" class="weather-big-icon"></i>`;

  // 3. Traffic Widget Setup
  generateTrafficInfo(cityInfo.city, coords.lat, coords.lon);

  // 4. News Widget Setup
  generateNewsInfo(cityInfo.city);
}

// Intelligent Traffic Simulation based on actual local time and routes
function generateTrafficInfo(city, lat, lon) {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  
  // Custom vias based on popular Brazilian capitals, or dynamic local naming
  let mainVias = [];
  const lowercaseCity = city.toLowerCase();

  if (lowercaseCity.includes("são paulo") || lowercaseCity.includes("sao paulo")) {
    mainVias = [
      { name: "Marginal Pinheiros", speedLimit: 90 },
      { name: "Marginal Tietê", speedLimit: 90 },
      { name: "Avenida Paulista", speedLimit: 50 },
      { name: "Avenida 23 de Maio", speedLimit: 80 }
    ];
  } else if (lowercaseCity.includes("rio de janeiro")) {
    mainVias = [
      { name: "Avenida Brasil", speedLimit: 80 },
      { name: "Linha Vermelha", speedLimit: 90 },
      { name: "Ponte Rio-Niterói", speedLimit: 80 },
      { name: "Avenida Atlântica", speedLimit: 50 }
    ];
  } else if (lowercaseCity.includes("belo horizonte")) {
    mainVias = [
      { name: "Avenida Amazonas", speedLimit: 60 },
      { name: "Avenida Afonso Pena", speedLimit: 60 },
      { name: "Anel Rodoviário Celso Mello", speedLimit: 80 },
      { name: "Avenida Antônio Carlos", speedLimit: 70 }
    ];
  } else if (lowercaseCity.includes("curitiba")) {
    mainVias = [
      { name: "Linha Verde", speedLimit: 70 },
      { name: "Avenida das Torres", speedLimit: 80 },
      { name: "Avenida Visconde de Guarapuava", speedLimit: 60 },
      { name: "Via Rápida Centro-Bairro", speedLimit: 60 }
    ];
  } else {
    // Dynamic fallback vias for other cities
    mainVias = [
      { name: `Avenida Central de ${city}`, speedLimit: 60 },
      { name: "Rodovia de Acesso Principal", speedLimit: 80 },
      { name: "Avenida Beira-Mar / Contorno", speedLimit: 60 },
      { name: "Via Expressa Municipal", speedLimit: 70 }
    ];
  }

  // Determine Traffic state by local hour
  // Rush hours: 07:30 - 09:30 and 17:30 - 19:30
  let isRushHour = false;
  if ((hours === 7 && minutes >= 30) || (hours === 8) || (hours === 9 && minutes <= 30)) {
    isRushHour = true;
  } else if ((hours === 17 && minutes >= 30) || (hours === 18) || (hours === 19 && minutes <= 30)) {
    isRushHour = true;
  }

  let isNight = (hours >= 22 || hours < 6);

  let generalStatus = "Moderado";
  let badgeClass = "status-orange";
  let summaryText = `Tráfego com velocidade média padrão no centro de ${city}. Alguns pontos de atenção em cruzamentos.`;

  if (isRushHour) {
    generalStatus = "Congestionado";
    badgeClass = "status-red";
    summaryText = `Horário de pico em ${city}. Retenções significativas nas principais vias arteriais e acessos rodoviários devido ao fluxo intenso.`;
  } else if (isNight) {
    generalStatus = "Livre";
    badgeClass = "status-green";
    summaryText = `Fluxo livre de trânsito em ${city}. Vias totalmente limpas com excelente visibilidade e trafegabilidade.`;
  }

  trafficGeneralBadge.textContent = generalStatus;
  trafficGeneralBadge.className = `card-status ${badgeClass}`;
  trafficSummaryEl.textContent = summaryText;

  // Render traffic live map from Waze (completely free & real-time)
  const mapContainer = document.getElementById('traffic-map-container');
  if (mapContainer) {
    mapContainer.innerHTML = `
      <iframe 
        src="https://embed.waze.com/iframe?zoom=14&lat=${lat}&lon=${lon}&ct=livemap&pin=0" 
        width="100%" 
        height="100%" 
        allowfullscreen
        title="Mapa de trânsito em tempo real - Waze">
      </iframe>
    `;
  }

  // Generate individual route statuses
  let routesHTML = "";
  mainVias.slice(0, 3).forEach((via, index) => {
    let routeStatus = "Normal";
    let statusClass = "traffic-light";
    let detail = "Tempo normal de viagem";
    
    // Random elements blended with rush hour rules
    let seed = (hours + index) % 3; 
    
    if (isRushHour) {
      if (index === 0 || index === 2) {
        routeStatus = "Congestionado";
        statusClass = "traffic-heavy";
        detail = "Lentidão acentuada, atraso +25 min";
      } else {
        routeStatus = "Lento";
        statusClass = "traffic-moderate";
        detail = "Fluxo carregado, atraso +10 min";
      }
    } else if (isNight) {
      routeStatus = "Fluido";
      statusClass = "traffic-light";
      detail = "Sem lentidão registrada";
    } else {
      // Normal hours
      if (seed === 1) {
        routeStatus = "Lento";
        statusClass = "traffic-moderate";
        detail = "Ponto de lentidão localizado, +5 min";
      } else {
        routeStatus = "Fluido";
        statusClass = "traffic-light";
        detail = "Fluxo normal de veículos";
      }
    }

    routesHTML += `
      <div class="route-item">
        <div class="route-info">
          <span class="route-name">${via.name}</span>
          <span class="route-meta">${detail} • Limite: ${via.speedLimit} km/h</span>
        </div>
        <span class="route-status ${statusClass}">${routeStatus}</span>
      </div>
    `;
  });

  trafficRoutesEl.innerHTML = routesHTML;
}

// Generate News customized for detected city
function generateNewsInfo(city) {
  // Realistic localized news feed templates
  const localNewsTemplates = [
    {
      category: "Mobilidade",
      template: (c) => `Prefeitura de ${c} anuncia nova fase de expansão de ciclovias e pavimentação de vias principais.`
    },
    {
      category: "Cultura",
      template: (c) => `Festival gastronômico e cultural de ${c} deve movimentar a economia local e atrair turistas neste fim de semana.`
    },
    {
      category: "Clima",
      template: (c) => `Defesa Civil de ${c} emite alerta meteorológico e orienta moradores de áreas de risco.`
    },
    {
      category: "Tecnologia",
      template: (c) => `Polo tecnológico regional sediado em ${c} oferece mais de 300 vagas de emprego em startups.`
    },
    {
      category: "Esportes",
      template: (c) => `Estádio municipal em ${c} passa por vistoria para sediar jogos decisivos do campeonato regional.`
    }
  ];

  // Standard national/global news for high quality reporting mix
  const globalNews = [
    {
      category: "Economia",
      headline: "Bolsa de Valores fecha em alta impulsionada por ações de tecnologia e dados positivos do setor produtivo."
    },
    {
      category: "Ciência",
      headline: "Pesquisadores brasileiros participam de descoberta histórica sobre conservação de ecossistemas florestais."
    },
    {
      category: "Inovação",
      headline: "Nova regulamentação nacional de veículos elétricos e híbridos promete acelerar eletrificação da frota urbana."
    }
  ];

  // Combine both sources
  let newsList = [];

  // 3 localized headlines
  localNewsTemplates.slice(0, 3).forEach((item) => {
    newsList.push({
      category: item.category,
      headline: item.template(city),
      time: "Há 1 hora",
      source: "InfoCidade Local"
    });
  });

  // 2 global headlines
  globalNews.slice(0, 2).forEach((item) => {
    newsList.push({
      category: item.category,
      headline: item.headline,
      time: "Há 2 horas",
      source: "Portal Nacional"
    });
  });

  // Render news to UI
  let newsHTML = "";
  newsList.forEach((news) => {
    newsHTML += `
      <div class="news-item">
        <span class="news-badge">${news.category}</span>
        <div class="news-details">
          <h3 class="news-headline">${news.headline}</h3>
          <span class="news-time-source">${news.time} • Fonte: ${news.source}</span>
        </div>
      </div>
    `;
  });

  newsListEl.innerHTML = newsHTML;
}
