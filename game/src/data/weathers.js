// Ten weathers. fly scales how much bees forage; visit scales how many visitors come;
// tea and cakes move with the cold. Each season draws from its own odds.

export const WEATHERS = {
  sunny: { id: 'sunny', name: 'Sunny', icon: 'sun', fly: 1.1, visit: 1.1, rain: 0, snow: 0, wind: 0.1, tea: 0.9 },
  warm: { id: 'warm', name: 'Warm & still', icon: 'sun', fly: 1.25, visit: 1.15, rain: 0, snow: 0, wind: 0, tea: 0.85 },
  hot: { id: 'hot', name: 'Heatwave', icon: 'hot', fly: 0.8, visit: 0.95, rain: 0, snow: 0, wind: 0, tea: 0.7 },
  breezy: { id: 'breezy', name: 'Breezy', icon: 'wind', fly: 0.85, visit: 1.0, rain: 0, snow: 0, wind: 0.8, tea: 1.0 },
  cloudy: { id: 'cloudy', name: 'Overcast', icon: 'cloud', fly: 0.75, visit: 0.95, rain: 0, snow: 0, wind: 0.3, tea: 1.1 },
  drizzle: { id: 'drizzle', name: 'Drizzle', icon: 'drizzle', fly: 0.4, visit: 0.8, rain: 0.35, snow: 0, wind: 0.3, tea: 1.25 },
  rain: { id: 'rain', name: 'Rain', icon: 'rain', fly: 0.08, visit: 0.6, rain: 0.85, snow: 0, wind: 0.5, tea: 1.4 },
  storm: { id: 'storm', name: 'Storm', icon: 'storm', fly: 0, visit: 0.35, rain: 1, snow: 0, wind: 1, tea: 1.5 },
  frost: { id: 'frost', name: 'Hard frost', icon: 'frost', fly: 0.05, visit: 0.8, rain: 0, snow: 0.1, wind: 0.1, tea: 1.5 },
  snow: { id: 'snow', name: 'Snow', icon: 'snow', fly: 0, visit: 0.6, rain: 0, snow: 0.9, wind: 0.3, tea: 1.6 },
};

export const SEASON_ODDS = {
  spring: { sunny: 3, warm: 1, breezy: 2, cloudy: 2, drizzle: 2, rain: 1.5, storm: 0.3, frost: 0.4 },
  summer: { sunny: 4, warm: 3, hot: 1.4, breezy: 1.5, cloudy: 1.5, drizzle: 0.8, rain: 0.8, storm: 0.4 },
  autumn: { sunny: 2, breezy: 2.5, cloudy: 3, drizzle: 2, rain: 2, storm: 0.8, frost: 0.6 },
  winter: { sunny: 1.5, cloudy: 3, frost: 3, snow: 2.5, rain: 1, storm: 0.5, drizzle: 0.6 },
};
