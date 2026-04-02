import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Activity, FileText, DollarSign, TrendingUp, Plus, Camera, Upload, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Helper function to round minutes to nearest 5
const roundToNearest5 = (minutes) => {
  const num = parseInt(minutes);
  const rounded = Math.round(num / 5) * 5;
  return (rounded === 60 ? 55 : rounded).toString().padStart(2, '0');
};

// Helper function to get current time in 12-hour format
const getCurrentTime12Hour = () => {
  const now = new Date();
  let hours = now.getHours();
  const minutes = roundToNearest5(now.getMinutes().toString());
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // 0 should be 12
  return { hours: hours.toString(), minutes, ampm };
};

// Convert 12-hour to 24-hour format for backend
const to24Hour = (hours, minutes, ampm) => {
  let h = parseInt(hours);
  if (ampm === 'PM' && h !== 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return `${h.toString().padStart(2, '0')}:${minutes}`;
};

// Convert 24-hour to 12-hour format for display
const to12Hour = (time24) => {
  if (!time24) return { hours: '12', minutes: '00', ampm: 'AM' };
  const [h, m] = time24.split(':');
  let hours = parseInt(h);
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  // Round minutes to nearest 5 for dropdown compatibility
  const roundedMinutes = roundToNearest5(m || '00');
  return { hours: hours.toString(), minutes: roundedMinutes, ampm };
};

const getCurrencySymbol = (currency) => {
  const symbols = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
    AED: 'د.إ',
    JPY: '¥',
    CNY: '¥',
    AUD: 'A$',
    CAD: 'C$',
    CHF: 'CHF',
  };
  return symbols[currency] || currency;
};

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalRecords: 0,
    totalCharges: 0,
    thisMonthCases: 0,
    thisMonthCharges: 0,
  });
  const [recentRecords, setRecentRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [hospitalSuggestions, setHospitalSuggestions] = useState([]);
  const [showHospitalDropdown, setShowHospitalDropdown] = useState(false);
  const hospitalInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [isExtracting, setIsExtracting] = useState(false);
  
  // Time state with AM/PM
  const currentTime = getCurrentTime12Hour();
  const [timeInHours, setTimeInHours] = useState(currentTime.hours);
  const [timeInMinutes, setTimeInMinutes] = useState(currentTime.minutes);
  const [timeInAmPm, setTimeInAmPm] = useState(currentTime.ampm);
  const [timeOutHours, setTimeOutHours] = useState(currentTime.hours);
  const [timeOutMinutes, setTimeOutMinutes] = useState(currentTime.minutes);
  const [timeOutAmPm, setTimeOutAmPm] = useState(currentTime.ampm);
  
  const [formData, setFormData] = useState({
    hospital_name: '',
    department: 'General Surgery',
    patient_name: '',
    patient_age: '',
    patient_gender: 'Male',
    date: new Date().toISOString().split('T')[0],
    procedure: '',
    anaesthesia_given: '',
    asa_grade: 'ASA I',
    charges: '',
    currency: 'INR',
    remark: '',
  });

  // OCR Image Processing
  const handleImageCapture = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    setIsExtracting(true);
    toast.info('Analyzing image... Please wait');

    try {
      // Convert image to base64
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64Image = e.target.result;
        
        try {
          const response = await axios.post(`${API}/ocr/extract`, {
            image_base64: base64Image
          });

          if (response.data.success && response.data.extracted_data) {
            const data = response.data.extracted_data;
            
            // Update form with extracted data
            setFormData(prev => ({
              ...prev,
              hospital_name: data.hospital_name || prev.hospital_name,
              department: data.department || prev.department,
              patient_name: data.patient_name || prev.patient_name,
              patient_age: data.patient_age ? data.patient_age.toString() : prev.patient_age,
              patient_gender: data.patient_gender || prev.patient_gender,
              date: data.date || prev.date,
              procedure: data.procedure || prev.procedure,
              anaesthesia_given: data.anaesthesia_given || prev.anaesthesia_given,
              asa_grade: data.asa_grade || prev.asa_grade,
              charges: data.charges ? data.charges.toString() : prev.charges,
              remark: data.remark || prev.remark,
            }));

            // Update time if extracted
            if (data.time_in) {
              const timeIn = to12Hour(data.time_in);
              setTimeInHours(timeIn.hours);
              setTimeInMinutes(timeIn.minutes);
              setTimeInAmPm(timeIn.ampm);
            }
            if (data.time_out) {
              const timeOut = to12Hour(data.time_out);
              setTimeOutHours(timeOut.hours);
              setTimeOutMinutes(timeOut.minutes);
              setTimeOutAmPm(timeOut.ampm);
            }

            toast.success('Data extracted successfully! Please verify and complete missing fields.');
          } else {
            toast.warning('Could not extract data from image. Please fill manually.');
          }
        } catch (error) {
          console.error('OCR Error:', error);
          toast.error('Failed to process image. Please try again or fill manually.');
        } finally {
          setIsExtracting(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('File read error:', error);
      toast.error('Failed to read image file');
      setIsExtracting(false);
    }
    
    // Reset file input
    event.target.value = '';
  };

  useEffect(() => {
    fetchDashboardData();
    fetchHospitals();
  }, []);

  const fetchHospitals = async () => {
    try {
      const response = await axios.get(`${API}/hospitals`);
      setHospitalSuggestions(response.data.hospitals || []);
    } catch (error) {
      console.error('Error fetching hospitals:', error);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const recordsResponse = await axios.get(`${API}/records`);
      const records = recordsResponse.data;

      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();
      const currentMonthStr = `${currentYear}-${currentMonth.toString().padStart(2, '0')}`;

      const thisMonthRecords = records.filter((r) => r.date.startsWith(currentMonthStr));

      setStats({
        totalRecords: records.length,
        totalCharges: records.reduce((sum, r) => sum + r.charges, 0),
        thisMonthCases: thisMonthRecords.length,
        thisMonthCharges: thisMonthRecords.reduce((sum, r) => sum + r.charges, 0),
      });

      // Show only current month's records in recent cases (sorted by date desc)
      const sortedThisMonth = thisMonthRecords.sort((a, b) => {
        const dateTimeA = `${a.date} ${a.time_in || '00:00'}`;
        const dateTimeB = `${b.date} ${b.time_in || '00:00'}`;
        return dateTimeB.localeCompare(dateTimeA);
      });
      setRecentRecords(sortedThisMonth.slice(0, 10));
      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  };

  // Format date to DD/MM/YYYY
  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  };

  const handleOpenDialog = () => {
    // Auto-detect current time
    const currentTime = getCurrentTime12Hour();
    setTimeInHours(currentTime.hours);
    setTimeInMinutes(currentTime.minutes);
    setTimeInAmPm(currentTime.ampm);
    setTimeOutHours(currentTime.hours);
    setTimeOutMinutes(currentTime.minutes);
    setTimeOutAmPm(currentTime.ampm);
    
    setFormData({
      hospital_name: '',
      department: 'General Surgery',
      patient_name: '',
      patient_age: '',
      patient_gender: 'Male',
      date: new Date().toISOString().split('T')[0],
      procedure: '',
      anaesthesia_given: '',
      asa_grade: 'ASA I',
      charges: '',
      currency: 'INR',
      remark: '',
    });
    setShowDialog(true);
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setShowHospitalDropdown(false);
  };

  const handleHospitalSelect = (hospital) => {
    setFormData({ ...formData, hospital_name: hospital });
    setShowHospitalDropdown(false);
  };

  const filteredHospitals = hospitalSuggestions.filter(h =>
    h.toLowerCase().includes(formData.hospital_name.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      hospital_name: formData.hospital_name,
      department: formData.department,
      patient: {
        name: formData.patient_name,
        age: parseInt(formData.patient_age),
        gender: formData.patient_gender,
      },
      date: formData.date,
      time_in: to24Hour(timeInHours, timeInMinutes, timeInAmPm),
      time_out: to24Hour(timeOutHours, timeOutMinutes, timeOutAmPm),
      procedure: formData.procedure,
      anaesthesia_given: formData.anaesthesia_given,
      asa_grade: formData.asa_grade,
      charges: parseFloat(formData.charges),
      currency: formData.currency,
      remark: formData.remark,
    };

    try {
      await axios.post(`${API}/records`, payload);
      toast.success('Record created successfully');
      fetchDashboardData();
      fetchHospitals();
      handleCloseDialog();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error saving record');
    }
  };

  const statCards = [
    {
      title: 'Total Records',
      value: stats.totalRecords,
      icon: FileText,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'Total Charges',
      value: `₹${stats.totalCharges.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
      icon: DollarSign,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100',
    },
    {
      title: 'This Month Cases',
      value: stats.thisMonthCases,
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      title: 'This Month Charges',
      value: `₹${stats.thisMonthCharges.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
      icon: Activity,
      color: 'text-pink-600',
      bgColor: 'bg-pink-100',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-slate-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Plus Jakarta Sans' }}>
            Dashboard
          </h1>
          <p className="text-purple-100">Welcome back! Here's an overview of your anaesthesia records.</p>
        </div>
        <Button
          onClick={handleOpenDialog}
          className="bg-gradient-to-r from-pink-500 to-orange-400 hover:from-pink-600 hover:to-orange-500 text-white btn-primary shadow-lg"
          data-testid="add-record-button"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add New Record
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          const gradients = [
            'from-blue-500 to-cyan-500',
            'from-green-500 to-emerald-500',
            'from-purple-500 to-pink-500',
            'from-orange-500 to-red-500',
          ];
          return (
            <Card
              key={index}
              className={`dashboard-card border-0 shadow-2xl bg-gradient-to-br ${gradients[index]} text-white`}
              data-testid={`stat-card-${index}`}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-white/80 uppercase tracking-wide mb-2">{stat.title}</p>
                    <p className="text-3xl font-bold text-white" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                      {stat.value}
                    </p>
                  </div>
                  <div className="bg-white/20 backdrop-blur-sm p-3 rounded-lg">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-purple-200 shadow-xl bg-white/95 backdrop-blur" data-testid="recent-records-card">
        <CardHeader className="border-b border-purple-100 bg-gradient-to-r from-purple-50 to-pink-50">
          <CardTitle className="text-2xl font-semibold text-purple-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>
            This Month's Cases
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {recentRecords.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No records found for this month</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                    <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                      Serial
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                      Date
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                      Hospital
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                      Patient
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                      Procedure
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                      Charges
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentRecords.map((record, index) => (
                    <tr
                      key={record.id}
                      className="border-b border-slate-100 table-row-hover"
                      data-testid={`recent-record-${index}`}
                    >
                      <td className="py-3 px-4 text-slate-700 font-medium">{record.serial_number}</td>
                      <td className="py-3 px-4 text-slate-700">{formatDate(record.date)}</td>
                      <td className="py-3 px-4 text-slate-700">{record.hospital_name}</td>
                      <td className="py-3 px-4 text-slate-700">{record.patient.name}</td>
                      <td className="py-3 px-4 text-slate-700">{record.procedure}</td>
                      <td className="py-3 px-4 text-slate-700 font-medium">
                        {getCurrencySymbol(record.currency || 'INR')}{record.charges.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Record Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white" data-testid="record-dialog">
          <DialogHeader>
            <DialogTitle className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent" style={{ fontFamily: 'Plus Jakarta Sans' }}>
              Add New Patient Record
            </DialogTitle>
            <DialogDescription className="text-slate-600">
              Fill in the patient and procedure details below or scan a document
            </DialogDescription>
          </DialogHeader>

          {/* Camera/Upload Section */}
          <div className="bg-gradient-to-r from-indigo-50 to-violet-50 p-4 rounded-xl border border-indigo-200 mb-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-indigo-600" />
                <span className="text-indigo-900 font-medium">Auto-fill from Image</span>
              </div>
              <div className="flex gap-3">
                <input
                  type="file"
                  ref={cameraInputRef}
                  accept="image/*"
                  capture="environment"
                  onChange={handleImageCapture}
                  className="hidden"
                />
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleImageCapture}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={isExtracting}
                  className="border-indigo-300 text-indigo-700 hover:bg-indigo-100"
                  data-testid="camera-capture-btn"
                >
                  {isExtracting ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4 mr-2" />
                  )}
                  Take Photo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isExtracting}
                  className="border-indigo-300 text-indigo-700 hover:bg-indigo-100"
                  data-testid="gallery-upload-btn"
                >
                  {isExtracting ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4 mr-2" />
                  )}
                  Upload Image
                </Button>
              </div>
            </div>
            {isExtracting && (
              <p className="text-sm text-indigo-600 mt-2 text-center">
                Analyzing image with AI... This may take a few seconds
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Hospital & Date Section */}
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 p-6 rounded-xl border border-blue-200">
              <h3 className="text-lg font-semibold text-blue-900 mb-4 flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                Hospital, Date & Time Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative">
                  <Label htmlFor="hospital_name" className="text-blue-900 font-medium">Hospital Name *</Label>
                  <Input
                    id="hospital_name"
                    ref={hospitalInputRef}
                    value={formData.hospital_name}
                    onChange={(e) => {
                      setFormData({ ...formData, hospital_name: e.target.value });
                      setShowHospitalDropdown(true);
                    }}
                    onFocus={() => setShowHospitalDropdown(true)}
                    onBlur={() => setTimeout(() => setShowHospitalDropdown(false), 200)}
                    required
                    autoComplete="off"
                    className="mt-1 border-blue-200 focus:ring-blue-500"
                    data-testid="hospital-name-input"
                    placeholder="Type to search or add new..."
                  />
                  {showHospitalDropdown && filteredHospitals.length > 0 && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-blue-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                      {filteredHospitals.map((hospital, index) => (
                        <div
                          key={index}
                          className="px-4 py-2 hover:bg-blue-50 cursor-pointer text-slate-700"
                          onMouseDown={() => handleHospitalSelect(hospital)}
                          data-testid={`hospital-suggestion-${index}`}
                        >
                          {hospital}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="department" className="text-blue-900 font-medium">Department *</Label>
                  <Select
                    value={formData.department}
                    onValueChange={(value) => setFormData({ ...formData, department: value })}
                  >
                    <SelectTrigger className="mt-1 border-blue-200" data-testid="department-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="General Surgery">General Surgery</SelectItem>
                      <SelectItem value="Obstetrics and Gynaecology">Obstetrics and Gynaecology</SelectItem>
                      <SelectItem value="Orthopedic">Orthopedic</SelectItem>
                      <SelectItem value="Urology">Urology</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="date" className="text-blue-900 font-medium">Date *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    className="mt-1 border-blue-200 focus:ring-blue-500"
                    data-testid="date-input"
                  />
                </div>
                <div>
                  <Label htmlFor="time_in" className="text-blue-900 font-medium">Time In *</Label>
                  <div className="flex gap-2 mt-1">
                    <Select value={timeInHours} onValueChange={setTimeInHours}>
                      <SelectTrigger className="w-20 border-blue-200" data-testid="time-in-hours">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[...Array(12)].map((_, i) => (
                          <SelectItem key={i+1} value={(i+1).toString()}>{(i+1).toString().padStart(2, '0')}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <span className="flex items-center text-blue-900 font-bold">:</span>
                    <Select value={timeInMinutes} onValueChange={setTimeInMinutes}>
                      <SelectTrigger className="w-20 border-blue-200" data-testid="time-in-minutes">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map((m) => (
                          <SelectItem key={m} value={m}>{m}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={timeInAmPm} onValueChange={setTimeInAmPm}>
                      <SelectTrigger className="w-20 border-blue-200 font-semibold" data-testid="time-in-ampm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="AM">AM</SelectItem>
                        <SelectItem value="PM">PM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="time_out" className="text-blue-900 font-medium">Time Out *</Label>
                  <div className="flex gap-2 mt-1">
                    <Select value={timeOutHours} onValueChange={setTimeOutHours}>
                      <SelectTrigger className="w-20 border-blue-200" data-testid="time-out-hours">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[...Array(12)].map((_, i) => (
                          <SelectItem key={i+1} value={(i+1).toString()}>{(i+1).toString().padStart(2, '0')}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <span className="flex items-center text-blue-900 font-bold">:</span>
                    <Select value={timeOutMinutes} onValueChange={setTimeOutMinutes}>
                      <SelectTrigger className="w-20 border-blue-200" data-testid="time-out-minutes">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map((m) => (
                          <SelectItem key={m} value={m}>{m}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={timeOutAmPm} onValueChange={setTimeOutAmPm}>
                      <SelectTrigger className="w-20 border-blue-200 font-semibold" data-testid="time-out-ampm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="AM">AM</SelectItem>
                        <SelectItem value="PM">PM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>

            {/* Patient Details Section */}
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-xl border border-purple-200">
              <h3 className="text-lg font-semibold text-purple-900 mb-4 flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                Patient Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="patient_name" className="text-purple-900 font-medium">Name *</Label>
                  <Input
                    id="patient_name"
                    value={formData.patient_name}
                    onChange={(e) => setFormData({ ...formData, patient_name: e.target.value })}
                    required
                    className="mt-1 border-purple-200 focus:ring-purple-500"
                    data-testid="patient-name-input"
                  />
                </div>
                <div>
                  <Label htmlFor="patient_age" className="text-purple-900 font-medium">Age (Years) *</Label>
                  <Input
                    id="patient_age"
                    type="number"
                    min="0"
                    value={formData.patient_age}
                    onChange={(e) => setFormData({ ...formData, patient_age: e.target.value })}
                    required
                    className="mt-1 border-purple-200 focus:ring-purple-500"
                    data-testid="patient-age-input"
                  />
                </div>
                <div>
                  <Label htmlFor="patient_gender" className="text-purple-900 font-medium">Gender *</Label>
                  <Select
                    value={formData.patient_gender}
                    onValueChange={(value) => setFormData({ ...formData, patient_gender: value })}
                  >
                    <SelectTrigger className="mt-1 border-purple-200" data-testid="patient-gender-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Procedure & Anaesthesia Section */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl border border-green-200">
              <h3 className="text-lg font-semibold text-green-900 mb-4 flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                Procedure & Anaesthesia Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="procedure" className="text-green-900 font-medium">Procedure *</Label>
                  <Input
                    id="procedure"
                    value={formData.procedure}
                    onChange={(e) => setFormData({ ...formData, procedure: e.target.value })}
                    required
                    className="mt-1 border-green-200 focus:ring-green-500"
                    data-testid="procedure-input"
                  />
                </div>
                <div>
                  <Label htmlFor="anaesthesia_given" className="text-green-900 font-medium">Anaesthesia Given *</Label>
                  <Input
                    id="anaesthesia_given"
                    value={formData.anaesthesia_given}
                    onChange={(e) => setFormData({ ...formData, anaesthesia_given: e.target.value })}
                    required
                    className="mt-1 border-green-200 focus:ring-green-500"
                    data-testid="anaesthesia-input"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="asa_grade" className="text-green-900 font-medium">ASA Physical Status Classification *</Label>
                  <Select
                    value={formData.asa_grade}
                    onValueChange={(value) => setFormData({ ...formData, asa_grade: value })}
                  >
                    <SelectTrigger className="mt-1 border-green-200" data-testid="asa-grade-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ASA I">ASA I - Normal healthy patient</SelectItem>
                      <SelectItem value="ASA II">ASA II - Mild systemic disease</SelectItem>
                      <SelectItem value="ASA III">ASA III - Severe systemic disease</SelectItem>
                      <SelectItem value="ASA IV">ASA IV - Severe disease that is a constant threat to life</SelectItem>
                      <SelectItem value="ASA V">ASA V - Moribund patient not expected to survive</SelectItem>
                      <SelectItem value="ASA VI">ASA VI - Brain-dead organ donor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Financial Details Section */}
            <div className="bg-gradient-to-r from-orange-50 to-amber-50 p-6 rounded-xl border border-orange-200">
              <h3 className="text-lg font-semibold text-orange-900 mb-4 flex items-center gap-2">
                <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                Financial Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="currency" className="text-orange-900 font-medium">Currency *</Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => setFormData({ ...formData, currency: value })}
                  >
                    <SelectTrigger className="mt-1 border-orange-200" data-testid="currency-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INR">INR (₹) - Indian Rupee</SelectItem>
                      <SelectItem value="USD">USD ($) - US Dollar</SelectItem>
                      <SelectItem value="EUR">EUR (€) - Euro</SelectItem>
                      <SelectItem value="GBP">GBP (£) - British Pound</SelectItem>
                      <SelectItem value="AED">AED (د.إ) - UAE Dirham</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="charges" className="text-orange-900 font-medium">Charges *</Label>
                  <Input
                    id="charges"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.charges}
                    onChange={(e) => setFormData({ ...formData, charges: e.target.value })}
                    required
                    className="mt-1 border-orange-200 focus:ring-orange-500"
                    data-testid="charges-input"
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>

            {/* Remark Section */}
            <div className="bg-gradient-to-r from-rose-50 to-pink-50 p-6 rounded-xl border border-rose-200">
              <h3 className="text-lg font-semibold text-rose-900 mb-4 flex items-center gap-2">
                <div className="w-2 h-2 bg-rose-500 rounded-full"></div>
                Additional Information
              </h3>
              <div>
                <Label htmlFor="remark" className="text-rose-900 font-medium">Remark</Label>
                <textarea
                  id="remark"
                  value={formData.remark}
                  onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border border-rose-200 rounded-md focus:ring-rose-500 focus:border-rose-500 min-h-[80px]"
                  data-testid="remark-input"
                  placeholder="Enter any additional notes or remarks..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseDialog}
                className="border-slate-300 hover:bg-slate-100"
                data-testid="cancel-button"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white btn-primary shadow-lg"
                data-testid="submit-button"
              >
                Create Record
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
