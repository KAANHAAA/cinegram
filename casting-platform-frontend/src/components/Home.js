
import React, { useState, useEffect } from 'react';

function Home() {
  const [message, setMessage] = useState('');
  const [castingCalls, setCastingCalls] = useState([]);

  useEffect(() => {
    // Test backend connection
    fetch('http://localhost:5000/api/health')
      .then(res => res.json())
      .then(data => setMessage(data.message))
      .catch(err => setMessage('Backend connection failed'));

    // Get casting calls
    fetch('http://localhost:5000/api/casting/calls')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setCastingCalls(data.data.castingCalls);
        }
      })
      .catch(err => console.log('Casting calls fetch failed'));
  }, []);

  return (
    <div className="Home">
      <h2>Backend Status: {message}</h2>
      <h2>Available Casting Calls: {castingCalls.length}</h2>
      {castingCalls.map(call => (
        <div key={call._id} style={{margin: '10px', padding: '10px', border: '1px solid #ccc'}}>
          <h3>{call.title}</h3>
          <p>{call.description}</p>
          <p>Location: {call.location}</p>
        </div>
      ))}
    </div>
  );
}

export default Home;
