import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';
import PhotoUpload from '../components/PhotoUpload';
import DocumentUpload from '../components/DocumentUpload';

export default function AdmissionWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [studentId, setStudentId] = useState(null); // Set after step 2

  const [form, setForm] = useState({
    name: '',
    fatherName: '',
    mobile: '',
    emergencyContact: '',
    college: '',
    course: '',
    year: '',
    address: '',
    roomId: '',
    bedId: '',
    joiningDate: new Date().toISOString().split('T')[0],
    monthlyFee: '',
    securityDeposit: '',
    description: '',
    remarks: '',
  });

  const [rooms, setRooms] = useState([]);
  const [vacantBeds, setVacantBeds] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [documents, setDocuments] = useState([]);

  useEffect(() => {
    api.get('/rooms')
      .then(setRooms)
      .catch((err) => toast.error(err.message));
  }, []);

  useEffect(() => {
    if (form.roomId) {
      api.get(`/rooms/${form.roomId}/beds/vacant`)
        .then(setVacantBeds)
        .catch(console.error);
    } else {
      setVacantBeds([]);
      setForm((prev) => ({ ...prev, bedId: '' }));
    }
  }, [form.roomId]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));

    if (field === 'roomId') {
      setForm((prev) => ({ ...prev, roomId: e.target.value, bedId: '' }));
    }
  };

  const validateStep1 = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Full Name is required';
    if (form.mobile && !/^\d{10}$/.test(form.mobile.replace(/\D/g, ''))) {
      errs.mobile = 'Enter a valid 10-digit mobile number';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = () => {
    const errs = {};
    if (!form.roomId) errs.roomId = 'Room selection is recommended'; // Can be optional, but wizard usually requires it
    setErrors(errs);
    return Object.keys(errs).length === 0; // Returning true as room is optional in backend, but let's allow it
  };

  const nextStep = () => {
    if (step === 1) {
      if (!validateStep1()) return toast.error('Please fix validation errors');
      setStep(2);
    } else if (step === 2) {
      handleCreateStudent();
    } else if (step === 3) {
      setStep(4);
    }
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleCreateStudent = async () => {
    setSubmitting(true);
    const payload = { ...form };
    Object.keys(payload).forEach(key => {
      if (payload[key] === '') payload[key] = undefined;
    });

    try {
      const res = await api.post('/students', payload);
      setStudentId(res.id);
      toast.success('Student created! Proceeding to document upload.');
      setStep(3);
    } catch (err) {
      toast.error(err.message || 'Failed to create student');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinish = () => {
    navigate(`/students/${studentId}/edit`); // Or navigate to dashboard/fees
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1>Admission Wizard</h1>
          <p className="page-header-subtitle">Follow the steps to admit a new student.</p>
        </div>
      </div>

      {/* Stepper */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', padding: '0 2rem' }}>
        {['Personal Info', 'Hostel Assign', 'Documents', 'Payment Info'].map((label, index) => (
          <div key={index} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: step >= index + 1 ? 1 : 0.5 }}>
            <div style={{ 
              width: '32px', height: '32px', borderRadius: '50%', 
              backgroundColor: step >= index + 1 ? 'var(--primary)' : 'var(--bg-secondary)', 
              color: step >= index + 1 ? '#fff' : 'var(--text-muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: '0.5rem', fontWeight: 'bold'
            }}>
              {index + 1}
            </div>
            <span style={{ fontSize: '0.85rem', fontWeight: step >= index + 1 ? '600' : 'normal' }}>{label}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          {step === 1 && (
            <div className="form-grid">
              <div className="form-group full-width">
                <label className="form-label" htmlFor="name">Full Name *</label>
                <input id="name" className="form-control" type="text" placeholder="Student's full name" value={form.name} onChange={handleChange('name')} />
                {errors.name && <span className="form-error" style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{errors.name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="fatherName">Father's Name</label>
                <input id="fatherName" className="form-control" type="text" placeholder="Optional" value={form.fatherName} onChange={handleChange('fatherName')} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="mobile">Mobile Number</label>
                <input id="mobile" className="form-control" type="tel" placeholder="10-digit number" value={form.mobile} onChange={handleChange('mobile')} />
                {errors.mobile && <span className="form-error" style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{errors.mobile}</span>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="emergencyContact">Emergency Contact</label>
                <input id="emergencyContact" className="form-control" type="tel" placeholder="Optional" value={form.emergencyContact} onChange={handleChange('emergencyContact')} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="college">College</label>
                <input id="college" className="form-control" type="text" placeholder="Optional" value={form.college} onChange={handleChange('college')} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="course">Course</label>
                <input id="course" className="form-control" type="text" placeholder="Optional" value={form.course} onChange={handleChange('course')} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="year">Year</label>
                <select id="year" className="form-control" value={form.year} onChange={handleChange('year')}>
                  <option value="">Not Specified</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="5th Year">5th Year</option>
                  <option value="PG 1st Year">PG 1st Year</option>
                  <option value="PG 2nd Year">PG 2nd Year</option>
                </select>
              </div>
              <div className="form-group full-width">
                <label className="form-label" htmlFor="address">Address</label>
                <textarea id="address" className="form-control" style={{ minHeight: '80px', resize: 'vertical' }} placeholder="Optional residential address" value={form.address} onChange={handleChange('address')} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="roomId">Room</label>
                <select id="roomId" className="form-control" value={form.roomId} onChange={handleChange('roomId')}>
                  <option value="">Not Assigned</option>
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      Room {room.roomNumber} ({room.vacantBeds} beds vacant)
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="bedId">Bed</label>
                <select id="bedId" className="form-control" value={form.bedId} onChange={handleChange('bedId')} disabled={!form.roomId}>
                  <option value="">{form.roomId ? 'Not Assigned' : 'Select a room first'}</option>
                  {vacantBeds.map((bed) => (
                    <option key={bed.id} value={bed.id}>
                      {bed.bedId} — ₹{bed.monthlyCharge?.toLocaleString()}/mo
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="joiningDate">Joining Date</label>
                <input id="joiningDate" className="form-control" type="date" value={form.joiningDate} onChange={handleChange('joiningDate')} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="monthlyFee">Monthly Fee (₹)</label>
                <input id="monthlyFee" className="form-control" type="number" min="0" step="100" placeholder="Optional" value={form.monthlyFee} onChange={handleChange('monthlyFee')} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="securityDeposit">Security Deposit (₹)</label>
                <input id="securityDeposit" className="form-control" type="number" min="0" step="100" placeholder="Optional" value={form.securityDeposit} onChange={handleChange('securityDeposit')} />
              </div>
              <div className="form-group full-width">
                <label className="form-label" htmlFor="description">Description / Notes</label>
                <textarea id="description" className="form-control" style={{ minHeight: '80px', resize: 'vertical' }} placeholder="Any additional notes..." value={form.description} onChange={handleChange('description')} />
              </div>
              <div className="form-group full-width">
                <label className="form-label" htmlFor="remarks">Remarks</label>
                <textarea id="remarks" className="form-control" style={{ minHeight: '80px', resize: 'vertical' }} placeholder="Student remarks..." value={form.remarks} onChange={handleChange('remarks')} />
              </div>
            </div>
          )}

          {step === 3 && studentId && (
            <div>
              <div style={{ marginBottom: '2rem' }}>
                <PhotoUpload studentId={studentId} currentPhotoPath={null} onPhotoUpdated={() => {}} />
              </div>
              <DocumentUpload 
                studentId={studentId}
                documents={documents}
                onDocumentAdded={(doc) => setDocuments(prev => [...prev, doc])}
                onDocumentDeleted={(docId) => setDocuments(prev => prev.filter(d => d.id !== docId))}
              />
            </div>
          )}

          {step === 4 && studentId && (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎉</div>
              <h2>Admission Successful!</h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', maxWidth: '400px', margin: '0 auto 2rem auto' }}>
                The student has been successfully admitted to the hostel. You can now generate their fees and record the initial payment from the Fees section, or continue editing their profile.
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button className="btn btn-secondary" onClick={handleFinish}>
                  Go to Student Profile
                </button>
                <button className="btn btn-primary" onClick={() => navigate('/fees')}>
                  Go to Fees Dashboard
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {step < 4 && (
            <div className="form-actions" style={{ marginTop: '2rem', display: 'flex', justifyContent: 'space-between' }}>
              {step > 1 && step < 3 ? (
                <button type="button" className="btn btn-secondary" onClick={prevStep} disabled={submitting}>
                  Back
                </button>
              ) : <div></div>}

              <button type="button" className="btn btn-primary" onClick={nextStep} disabled={submitting}>
                {submitting ? 'Saving...' : step === 1 ? 'Next: Hostel Assign' : step === 2 ? 'Admit Student' : 'Continue to Payment'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
