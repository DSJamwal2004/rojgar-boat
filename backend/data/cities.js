// Approximate city-centre coordinates for Indian cities.
// Used only to estimate distance when a user gives a city but no GPS.
// Distances computed from these are flagged `approx` and shown as such in the UI.

const CITIES = [
  ["Delhi", 28.6139, 77.209, ["new delhi", "dilli"]],
  ["Noida", 28.5355, 77.391],
  ["Gurugram", 28.4595, 77.0266, ["gurgaon"]],
  ["Ghaziabad", 28.6692, 77.4538],
  ["Faridabad", 28.4089, 77.3178],
  ["Mumbai", 19.076, 72.8777, ["bombay"]],
  ["Thane", 19.2183, 72.9781],
  ["Navi Mumbai", 19.033, 73.0297],
  ["Pune", 18.5204, 73.8567],
  ["Nagpur", 21.1458, 79.0882],
  ["Nashik", 19.9975, 73.7898],
  ["Bengaluru", 12.9716, 77.5946, ["bangalore"]],
  ["Mysuru", 12.2958, 76.6394, ["mysore"]],
  ["Chennai", 13.0827, 80.2707, ["madras"]],
  ["Coimbatore", 11.0168, 76.9558],
  ["Madurai", 9.9252, 78.1198],
  ["Hyderabad", 17.385, 78.4867],
  ["Visakhapatnam", 17.6868, 83.2185, ["vizag"]],
  ["Vijayawada", 16.5062, 80.648],
  ["Kolkata", 22.5726, 88.3639, ["calcutta"]],
  ["Howrah", 22.5958, 88.2636],
  ["Bhubaneswar", 20.2961, 85.8245],
  ["Patna", 25.5941, 85.1376],
  ["Ranchi", 23.3441, 85.3096],
  ["Guwahati", 26.1445, 91.7362],
  ["Ahmedabad", 23.0225, 72.5714],
  ["Surat", 21.1702, 72.8311],
  ["Vadodara", 22.3072, 73.1812, ["baroda"]],
  ["Rajkot", 22.3039, 70.8022],
  ["Jaipur", 26.9124, 75.7873],
  ["Jodhpur", 26.2389, 73.0243],
  ["Udaipur", 24.5854, 73.7125],
  ["Kota", 25.2138, 75.8648],
  ["Lucknow", 26.8467, 80.9462],
  ["Kanpur", 26.4499, 80.3319],
  ["Agra", 27.1767, 78.0081],
  ["Varanasi", 25.3176, 82.9739, ["banaras", "kashi"]],
  ["Prayagraj", 25.4358, 81.8463, ["allahabad"]],
  ["Meerut", 28.9845, 77.7064],
  ["Bhopal", 23.2599, 77.4126],
  ["Indore", 22.7196, 75.8577],
  ["Gwalior", 26.2183, 78.1828],
  ["Jabalpur", 23.1815, 79.9864],
  ["Raipur", 21.2514, 81.6296],
  ["Chandigarh", 30.7333, 76.7794],
  ["Mohali", 30.7046, 76.7179],
  ["Ludhiana", 30.901, 75.8573],
  ["Amritsar", 31.634, 74.8723],
  ["Jalandhar", 31.326, 75.5762],
  ["Dehradun", 30.3165, 78.0322],
  ["Shimla", 31.1048, 77.1734],
  ["Jammu", 32.7266, 74.857],
  ["Srinagar", 34.0837, 74.7973],
  ["Kochi", 9.9312, 76.2673, ["cochin"]],
  ["Thiruvananthapuram", 8.5241, 76.9366, ["trivandrum"]],
  ["Kozhikode", 11.2588, 75.7804, ["calicut"]],
  ["Goa", 15.4909, 73.8278, ["panaji", "panjim"]],
].map(([name, lat, lng, aliases = []]) => ({ name, lat, lng, aliases }));

const index = new Map();
for (const c of CITIES) {
  index.set(c.name.toLowerCase(), c);
  for (const a of c.aliases) index.set(a, c);
}

function findCity(name) {
  if (!name) return null;
  return index.get(String(name).trim().toLowerCase()) || null;
}

module.exports = { CITIES, findCity, cityIndex: index };
