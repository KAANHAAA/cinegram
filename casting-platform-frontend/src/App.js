import React, { useState, useEffect } from 'react';
import './App.css';

// API Base URL
const API_BASE_URL = 'http://localhost:5000/api';

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [user, setUser] = useState(null);
  const [castingCalls, setCastingCalls] = useState([]);
  const [myCastingCalls, setMyCastingCalls] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCastingCall, setSelectedCastingCall] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    location: 'Any Location',
    ageRange: 'Any',
    gender: 'Any'
  });

  // Check for existing token on app load
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // Verify token and get user info
      fetchUserProfile(token);
    }
  }, []);

  // Fetch user profile
  const fetchUserProfile = async (token) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setUser(data.data.user);
        setCurrentPage(data.data.user.role === 'artist' ? 'artist-dashboard' : 'casting-director-dashboard');
      } else {
        localStorage.removeItem('token');
      }
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      localStorage.removeItem('token');
    }
  };

  // API call helper with token
  const apiCall = async (endpoint, options = {}) => {
    const token = localStorage.getItem('token');
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
      },
      ...options
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    return await response.json();
  };

  // Authentication Components
  const LoginForm = () => {
    const [formData, setFormData] = useState({ email: '', password: '' });

    const handleLogin = async (e) => {
      e.preventDefault();
      setLoading(true);
      try {
        const data = await apiCall('/auth/login', {
          method: 'POST',
          body: JSON.stringify(formData)
        });
        
        if (data.success) {
          setUser(data.data.user);
          localStorage.setItem('token', data.data.token);
          setCurrentPage(data.data.user.role === 'artist' ? 'artist-dashboard' : 'casting-director-dashboard');
        } else {
          alert(data.message);
        }
      } catch (error) {
        alert('Login failed: ' + error.message);
      }
      setLoading(false);
    };

    return (
      <div className="auth-container">
        <div className="auth-form">
          <h2>Login to Your Account</h2>
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <input
                type="email"
                placeholder="Email Address"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                required
                className="form-input"
              />
            </div>
            <div className="form-group">
              <input
                type="password"
                placeholder="Password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
                className="form-input"
              />
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary btn-full">
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          <p className="auth-switch">
            Don't have an account? 
            <button onClick={() => setCurrentPage('register')} className="btn-link">Sign Up</button>
          </p>
        </div>
      </div>
    );
  };

  const RegisterForm = () => {
    const [formData, setFormData] = useState({
      fullName: '',
      email: '',
      password: '',
      role: 'artist'
    });

    const handleRegister = async (e) => {
      e.preventDefault();
      setLoading(true);
      try {
        const data = await apiCall('/auth/register', {
          method: 'POST',
          body: JSON.stringify(formData)
        });
        
        if (data.success) {
          alert('Registration successful! Please login.');
          setCurrentPage('login');
        } else {
          alert(data.message);
        }
      } catch (error) {
        alert('Registration failed: ' + error.message);
      }
      setLoading(false);
    };

    return (
      <div className="auth-container">
        <div className="auth-form">
          <h2>Create Your Account</h2>
          <form onSubmit={handleRegister}>
            <div className="form-group">
              <input
                type="text"
                placeholder="Full Name"
                value={formData.fullName}
                onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                required
                className="form-input"
              />
            </div>
            <div className="form-group">
              <input
                type="email"
                placeholder="Email Address"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                required
                className="form-input"
              />
            </div>
            <div className="form-group">
              <input
                type="password"
                placeholder="Password (min 6 characters)"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
                minLength="6"
                className="form-input"
              />
            </div>
            <div className="form-group">
              <select
                value={formData.role}
                onChange={(e) => setFormData({...formData, role: e.target.value})}
                className="form-input"
              >
                <option value="artist">Join as Artist</option>
                <option value="casting_director">Join as Casting Director</option>
              </select>
            </div>
            <button type="submit" disabled={loading} className="btn btn-success btn-full">
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
          <p className="auth-switch">
            Already have an account? 
            <button onClick={() => setCurrentPage('login')} className="btn-link">Login</button>
          </p>
        </div>
      </div>
    );
  };

  // Casting Call Components
  const CastingCallCard = ({ castingCall, showApplyButton = false, showManageButton = false }) => {
    return (
      <div className="casting-card">
        <div className="casting-header">
          <h3>{castingCall.title}</h3>
          <span className="casting-company">{castingCall.company}</span>
        </div>
        <div className="casting-content">
          <p className="casting-description">{castingCall.description}</p>
          <div className="casting-details">
            <div className="detail-item">
              <strong>Location:</strong> {castingCall.location}
            </div>
            <div className="detail-item">
              <strong>Requirements:</strong> {castingCall.requirements.ageRange} years, {castingCall.requirements.gender}
            </div>
            <div className="detail-item">
              <strong>Deadline:</strong> {new Date(castingCall.applicationDeadline).toLocaleDateString()}
            </div>
            <div className="detail-item">
              <strong>Audition Date:</strong> {new Date(castingCall.auditionDate).toLocaleDateString()}
            </div>
          </div>
        </div>
        <div className="casting-actions">
          {showApplyButton && (
            <button 
              onClick={() => {
                setSelectedCastingCall(castingCall);
                setCurrentPage('apply');
              }}
              className="btn btn-primary"
            >
              Apply Now
            </button>
          )}
          {showManageButton && (
            <>
              <button 
                onClick={() => {
                  setSelectedCastingCall(castingCall);
                  setCurrentPage('manage-applications');
                }}
                className="btn btn-info"
              >
                View Applications ({castingCall.applications?.length || 0})
              </button>
              <button 
                onClick={() => {
                  setSelectedCastingCall(castingCall);
                  setCurrentPage('edit-casting-call');
                }}
                className="btn btn-secondary"
              >
                Edit
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  // Application Form Component
  const ApplicationForm = () => {
    const [step, setStep] = useState(1);
    const [responses, setResponses] = useState([]);
    const [photos, setPhotos] = useState([]);
    const [videos, setVideos] = useState([]);

    const handleQuestionResponse = (index, answer) => {
      const newResponses = [...responses];
      newResponses[index] = {
        question: selectedCastingCall.questions[index],
        answer: answer
      };
      setResponses(newResponses);
    };

    const submitApplication = async () => {
      setLoading(true);
      try {
        const data = await apiCall('/user/applications', {
          method: 'POST',
          body: JSON.stringify({
            castingCallId: selectedCastingCall._id,
            responses: responses
          })
        });
        
        if (data.success) {
          alert('Application submitted successfully!');
          setCurrentPage('artist-dashboard');
          setStep(1);
          setResponses([]);
          setPhotos([]);
          setVideos([]);
        } else {
          alert(data.message);
        }
      } catch (error) {
        alert('Application submission failed: ' + error.message);
      }
      setLoading(false);
    };

    return (
      <div className="application-container">
        <div className="application-header">
          <button 
            onClick={() => setCurrentPage('artist-dashboard')} 
            className="btn btn-secondary"
          >
            ← Back to Dashboard
          </button>
          <h2>Apply for: {selectedCastingCall?.title}</h2>
        </div>

        <div className="application-steps">
          <div className={`step ${step === 1 ? 'active' : ''}`}>Step 1: Questions</div>
          <div className={`step ${step === 2 ? 'active' : ''}`}>Step 2: Media</div>
          <div className={`step ${step === 3 ? 'active' : ''}`}>Step 3: Review</div>
        </div>

        {step === 1 && (
          <div className="step-content">
            <h3>Answer the Casting Director's Questions</h3>
            {selectedCastingCall?.questions?.map((question, index) => (
              <div key={index} className="form-group">
                <label>{question}</label>
                <textarea
                  value={responses[index]?.answer || ''}
                  onChange={(e) => handleQuestionResponse(index, e.target.value)}
                  placeholder="Your answer..."
                  className="form-input"
                  rows="4"
                  maxLength="1000"
                />
                <small>{(responses[index]?.answer || '').length}/1000 characters</small>
              </div>
            ))}
            <button 
              onClick={() => setStep(2)}
              disabled={responses.length < (selectedCastingCall?.questions?.length || 0)}
              className="btn btn-primary"
            >
              Next: Upload Media
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="step-content">
            <h3>Upload Photos and Videos</h3>
            <div className="upload-section">
              <div className="upload-group">
                <label>Photos (Max 5)</label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setPhotos([...e.target.files])}
                  className="form-input"
                />
                <small>{photos.length} photos selected</small>
              </div>
              <div className="upload-group">
                <label>Videos (Max 3)</label>
                <input
                  type="file"
                  accept="video/*"
                  multiple
                  onChange={(e) => setVideos([...e.target.files])}
                  className="form-input"
                />
                <small>{videos.length} videos selected</small>
              </div>
            </div>
            <div className="step-actions">
              <button onClick={() => setStep(1)} className="btn btn-secondary">
                Previous
              </button>
              <button onClick={() => setStep(3)} className="btn btn-primary">
                Next: Review
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="step-content">
            <h3>Review Your Application</h3>
            <div className="review-section">
              <h4>Casting Call Details</h4>
              <p><strong>Title:</strong> {selectedCastingCall?.title}</p>
              <p><strong>Company:</strong> {selectedCastingCall?.company}</p>
              
              <h4>Your Responses</h4>
              {responses.map((response, index) => (
                <div key={index} className="response-review">
                  <strong>Q: {response.question}</strong>
                  <p>A: {response.answer}</p>
                </div>
              ))}
              
              <h4>Media Files</h4>
              <p>Photos: {photos.length} files</p>
              <p>Videos: {videos.length} files</p>
            </div>
            <div className="step-actions">
              <button onClick={() => setStep(2)} className="btn btn-secondary">
                Previous
              </button>
              <button 
                onClick={submitApplication}
                disabled={loading}
                className="btn btn-success"
              >
                {loading ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Create Casting Call Form
  const CreateCastingCallForm = () => {
    const [formData, setFormData] = useState({
      title: '',
      description: '',
      company: '',
      location: '',
      applicationDeadline: '',
      auditionDate: '',
      requirements: {
        ageRange: 'Any',
        gender: 'Any'
      },
      slotsAvailable: 'Open',
      questions: ['']
    });

    const handleSubmit = async (e) => {
      e.preventDefault();
      setLoading(true);
      try {
        const data = await apiCall('/casting/calls', {
          method: 'POST',
          body: JSON.stringify(formData)
        });
        
        if (data.success) {
          alert('Casting call created successfully!');
          setCurrentPage('casting-director-dashboard');
          fetchMyCastingCalls();
        } else {
          alert(data.message);
        }
      } catch (error) {
        alert('Failed to create casting call: ' + error.message);
      }
      setLoading(false);
    };

    const addQuestion = () => {
      setFormData({
        ...formData,
        questions: [...formData.questions, '']
      });
    };

    const updateQuestion = (index, value) => {
      const newQuestions = [...formData.questions];
      newQuestions[index] = value;
      setFormData({
        ...formData,
        questions: newQuestions
      });
    };

    const removeQuestion = (index) => {
      const newQuestions = formData.questions.filter((_, i) => i !== index);
      setFormData({
        ...formData,
        questions: newQuestions
      });
    };

    return (
      <div className="form-container">
        <div className="form-header">
          <button 
            onClick={() => setCurrentPage('casting-director-dashboard')} 
            className="btn btn-secondary"
          >
            ← Back to Dashboard
          </button>
          <h2>Create New Casting Call</h2>
        </div>

        <form onSubmit={handleSubmit} className="casting-form">
          <div className="form-row">
            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                required
                className="form-input"
                placeholder="e.g., Lead Actor for Thriller Movie"
              />
            </div>
            <div className="form-group">
              <label>Company *</label>
              <input
                type="text"
                value={formData.company}
                onChange={(e) => setFormData({...formData, company: e.target.value})}
                required
                className="form-input"
                placeholder="Production House Name"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Description *</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              required
              className="form-input"
              rows="4"
              placeholder="Detailed description of the role and requirements..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Location *</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
                required
                className="form-input"
                placeholder="e.g., Mumbai, Maharashtra"
              />
            </div>
            <div className="form-group">
              <label>Available Slots</label>
              <input
                type="text"
                value={formData.slotsAvailable}
                onChange={(e) => setFormData({...formData, slotsAvailable: e.target.value})}
                className="form-input"
                placeholder="e.g., Open, 10, 5/20"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Application Deadline *</label>
              <input
                type="datetime-local"
                value={formData.applicationDeadline}
                onChange={(e) => setFormData({...formData, applicationDeadline: e.target.value})}
                required
                className="form-input"
                min={new Date().toISOString().slice(0, 16)}
              />
            </div>
            <div className="form-group">
              <label>Audition Date *</label>
              <input
                type="datetime-local"
                value={formData.auditionDate}
                onChange={(e) => setFormData({...formData, auditionDate: e.target.value})}
                required
                className="form-input"
                min={new Date().toISOString().slice(0, 16)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Age Range</label>
              <select
                value={formData.requirements.ageRange}
                onChange={(e) => setFormData({
                  ...formData,
                  requirements: { ...formData.requirements, ageRange: e.target.value }
                })}
                className="form-input"
              >
                <option value="Any">Any Age</option>
                <option value="15-25">15-25 years</option>
                <option value="25-35">25-35 years</option>
                <option value="35-45">35-45 years</option>
                <option value="45+">45+ years</option>
                <option value="15-35">15-35 years</option>
                <option value="25-45">25-45 years</option>
              </select>
            </div>
            <div className="form-group">
              <label>Gender</label>
              <select
                value={formData.requirements.gender}
                onChange={(e) => setFormData({
                  ...formData,
                  requirements: { ...formData.requirements, gender: e.target.value }
                })}
                className="form-input"
              >
                <option value="Any">Any Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Questions for Artists</label>
            {formData.questions.map((question, index) => (
              <div key={index} className="question-input">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => updateQuestion(index, e.target.value)}
                  placeholder={`Question ${index + 1}`}
                  className="form-input"
                />
                {formData.questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeQuestion(index)}
                    className="btn btn-danger btn-small"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addQuestion}
              className="btn btn-secondary btn-small"
            >
              Add Question
            </button>
          </div>

          <div className="form-actions">
            <button type="submit" disabled={loading} className="btn btn-success">
              {loading ? 'Creating...' : 'Create Casting Call'}
            </button>
          </div>
        </form>
      </div>
    );
  };

  // Artist Dashboard
  const ArtistDashboard = () => {
    useEffect(() => {
      fetchCastingCalls();
      fetchMyApplications();
    }, []);

    const fetchCastingCalls = async () => {
      try {
        const params = new URLSearchParams(filters);
        const data = await apiCall(`/casting/calls?${params}`);
        if (data.success) {
          setCastingCalls(data.data.castingCalls);
        }
      } catch (error) {
        console.error('Failed to fetch casting calls:', error);
      }
    };

    const fetchMyApplications = async () => {
      try {
        const data = await apiCall('/user/applications');
        if (data.success) {
          setMyApplications(data.data.applications);
        }
      } catch (error) {
        console.error('Failed to fetch applications:', error);
      }
    };

    const handleFilterChange = (key, value) => {
      setFilters({ ...filters, [key]: value });
    };

    useEffect(() => {
      fetchCastingCalls();
    }, [filters]);

    return (
      <div className="dashboard">
        <div className="dashboard-header">
          <div>
            <h1>Welcome, {user?.fullName}!</h1>
            <p>Find your next big opportunity</p>
          </div>
          <div className="dashboard-actions">
            <button 
              onClick={() => setCurrentPage('profile')} 
              className="btn btn-secondary"
            >
              Manage Profile
            </button>
            <button 
              onClick={() => {
                setUser(null);
                localStorage.removeItem('token');
                setCurrentPage('home');
              }} 
              className="btn btn-danger"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="dashboard-content">
          <div className="section">
            <div className="section-header">
              <h2>Available Casting Calls ({castingCalls.length})</h2>
              <div className="filters">
                <input
                  type="text"
                  placeholder="Search casting calls..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="filter-input"
                />
                <select
                  value={filters.location}
                  onChange={(e) => handleFilterChange('location', e.target.value)}
                  className="filter-select"
                >
                  <option value="Any Location">Any Location</option>
                  <option value="Mumbai">Mumbai</option>
                  <option value="Delhi">Delhi</option>
                  <option value="Bangalore">Bangalore</option>
                  <option value="Chennai">Chennai</option>
                  <option value="Hyderabad">Hyderabad</option>
                </select>
                <select
                  value={filters.ageRange}
                  onChange={(e) => handleFilterChange('ageRange', e.target.value)}
                  className="filter-select"
                >
                  <option value="Any">Any Age</option>
                  <option value="15-25">15-25 years</option>
                  <option value="25-35">25-35 years</option>
                  <option value="35-45">35-45 years</option>
                  <option value="45+">45+ years</option>
                </select>
                <select
                  value={filters.gender}
                  onChange={(e) => handleFilterChange('gender', e.target.value)}
                  className="filter-select"
                >
                  <option value="Any">Any Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            
            <div className="casting-grid">
              {castingCalls.map(call => (
                <CastingCallCard 
                  key={call._id} 
                  castingCall={call} 
                  showApplyButton={true} 
                />
              ))}
              {castingCalls.length === 0 && (
                <p className="no-results">No casting calls found matching your criteria.</p>
              )}
            </div>
          </div>

          <div className="section">
            <h2>My Applications ({myApplications.length})</h2>
            <div className="applications-grid">
              {myApplications.map(application => (
                <div key={application._id} className="application-card">
                  <h4>{application.castingCall.title}</h4>
                  <p><strong>Company:</strong> {application.castingCall.company}</p>
                  <p><strong>Location:</strong> {application.castingCall.location}</p>
                  <p><strong>Status:</strong> 
                    <span className={`status status-${application.status}`}>
                      {application.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </p>
                  <p><strong>Applied:</strong> {new Date(application.createdAt).toLocaleDateString()}</p>
                </div>
              ))}
              {myApplications.length === 0 && (
                <p className="no-results">You haven't applied to any casting calls yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Casting Director Dashboard
  const CastingDirectorDashboard = () => {
    useEffect(() => {
      fetchMyCastingCalls();
    }, []);

    const fetchMyCastingCalls = async () => {
      try {
        const data = await apiCall('/casting/my-calls');
        if (data.success) {
          setMyCastingCalls(data.data.castingCalls);
        }
      } catch (error) {
        console.error('Failed to fetch casting calls:', error);
      }
    };

    return (
      <div className="dashboard">
        <div className="dashboard-header">
          <div>
            <h1>Welcome, {user?.fullName}!</h1>
            <p>Manage your casting calls and applications</p>
          </div>
          <div className="dashboard-actions">
            <button 
              onClick={() => setCurrentPage('create-casting-call')} 
              className="btn btn-success"
            >
              Post New Casting Call
            </button>
            <button 
              onClick={() => setCurrentPage('profile')} 
              className="btn btn-secondary"
            >
              Manage Profile
            </button>
            <button 
              onClick={() => {
                setUser(null);
                localStorage.removeItem('token');
                setCurrentPage('home');
              }} 
              className="btn btn-danger"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="dashboard-content">
          <div className="section">
            <h2>Your Casting Calls ({myCastingCalls.length})</h2>
            <div className="casting-grid">
              {myCastingCalls.map(call => (
                <CastingCallCard 
                  key={call._id} 
                  castingCall={call} 
                  showManageButton={true} 
                />
              ))}
              {myCastingCalls.length === 0 && (
                <div className="empty-state">
                  <p>You haven't posted any casting calls yet.</p>
                  <button 
                    onClick={() => setCurrentPage('create-casting-call')} 
                    className="btn btn-primary"
                  >
                    Create Your First Casting Call
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Home Page
  const HomePage = () => (
    <div className="hero">
      <div className="hero-content">
        <h1>🎬 Professional Casting Platform</h1>
        <p>Connect talented artists with casting directors. Discover opportunities, showcase your skills, and build your career in entertainment.</p>
        <div className="hero-actions">
          <button onClick={() => setCurrentPage('login')} className="btn btn-primary btn-large">
            Login
          </button>
          <button onClick={() => setCurrentPage('register')} className="btn btn-success btn-large">
            Sign Up
          </button>
        </div>
        <div className="hero-stats">
          <div className="stat">
            <strong>{castingCalls.length}</strong>
            <span>Active Casting Calls</span>
          </div>
          <div className="stat">
            <strong>500+</strong>
            <span>Registered Artists</span>
          </div>
          <div className="stat">
            <strong>50+</strong>
            <span>Casting Directors</span>
          </div>
        </div>
      </div>
    </div>
  );

  // Render current page
  const renderPage = () => {
    switch(currentPage) {
      case 'home': return <HomePage />;
      case 'login': return <LoginForm />;
      case 'register': return <RegisterForm />;
      case 'artist-dashboard': return <ArtistDashboard />;
      case 'casting-director-dashboard': return <CastingDirectorDashboard />;
      case 'create-casting-call': return <CreateCastingCallForm />;
      case 'apply': return <ApplicationForm />;
      default: return <HomePage />;
    }
  };

  return (
    <div className="App">
      {renderPage()}
    </div>
  );
}

export default App;