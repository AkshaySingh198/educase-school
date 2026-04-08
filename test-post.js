const data = {
  name: "High School A",
  address: "123 Main St",
  latitude: 40.7128,
  longitude: -74.0060
};

fetch('http://localhost:3000/addSchool', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(data)
})
.then(res => res.json())
.then(data => console.log(data))
.catch(err => console.error(err));
