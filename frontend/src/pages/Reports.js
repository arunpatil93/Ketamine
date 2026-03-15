import { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Download, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CHART_COLORS = ['#93C5FD', '#86EFAC', '#FCD34D', '#FDA4AF', '#C4B5FD', '#7DD3FC'];
const DEPT_COLORS = ['#8B5CF6', '#EC4899', '#F97316', '#10B981'];

const Reports = () => {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);

  useEffect(() => {
    fetchReport();
  }, [selectedYear, selectedMonth]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/monthly`, {
        params: { year: selectedYear, month: selectedMonth },
      });
      setReportData(response.data);
    } catch (error) {
      toast.error('Error fetching report');
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      const response = await axios.get(`${API}/reports/export-pdf`, {
        params: { year: selectedYear, month: selectedMonth },
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report_${selectedYear}_${selectedMonth.toString().padStart(2, '0')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success('Report exported successfully');
    } catch (error) {
      toast.error('Error exporting report');
    }
  };

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-slate-500">Loading report...</div>
      </div>
    );
  }

  const hospitalBarData = reportData?.hospitals || [];
  const hospitalPieData = reportData?.hospitals.map((h) => ({ name: h.name, value: h.cases })) || [];
  
  // Department data
  const departmentBarData = reportData?.departments || [];
  const departmentPieData = reportData?.departments?.map((d) => ({ name: d.name, value: d.cases })) || [];

  const procedureData = {};
  reportData?.records?.forEach((record) => {
    const proc = record.procedure;
    if (!procedureData[proc]) {
      procedureData[proc] = 0;
    }
    procedureData[proc]++;
  });
  const procedurePieData = Object.entries(procedureData).map(([name, value]) => ({ name, value }));

  const dailyData = {};
  reportData?.records?.forEach((record) => {
    const day = record.date;
    if (!dailyData[day]) {
      dailyData[day] = { date: day, cases: 0, charges: 0 };
    }
    dailyData[day].cases++;
    dailyData[day].charges += record.charges;
  });
  const dailyLineData = Object.values(dailyData).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6" data-testid="reports-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Plus Jakarta Sans' }}>
            Monthly Reports
          </h1>
          <p className="text-purple-100">Comprehensive analytics and visualizations</p>
        </div>
        <Button
          onClick={handleExportPDF}
          className="bg-gradient-to-r from-pink-500 to-orange-500 hover:from-pink-600 hover:to-orange-600 text-white btn-primary shadow-lg"
          data-testid="export-pdf-button"
        >
          <Download className="w-5 h-5 mr-2" />
          Export PDF
        </Button>
      </div>

      <Card className="border-purple-200 shadow-xl bg-white/95 backdrop-blur">
        <CardContent className="p-6 bg-gradient-to-r from-blue-50 to-cyan-50">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <Calendar className="w-5 h-5 text-slate-500" />
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Month</label>
                <Select value={selectedMonth.toString()} onValueChange={(val) => setSelectedMonth(parseInt(val))}>
                  <SelectTrigger className="w-full sm:w-40" data-testid="month-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {months.map((month) => (
                      <SelectItem key={month.value} value={month.value.toString()}>
                        {month.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Year</label>
                <Select value={selectedYear.toString()} onValueChange={(val) => setSelectedYear(parseInt(val))}>
                  <SelectTrigger className="w-full sm:w-32" data-testid="year-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-500 to-cyan-500 text-white" data-testid="total-cases-card">
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-sm font-medium text-white/80 uppercase tracking-wide mb-2">Total Cases</p>
              <p className="text-5xl font-bold text-white" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                {reportData?.total_cases || 0}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-green-500 to-emerald-500 text-white" data-testid="total-charges-card">
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-sm font-medium text-white/80 uppercase tracking-wide mb-2">Total Charges</p>
              <p className="text-5xl font-bold text-white" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                ₹{(reportData?.total_charges || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-purple-200 shadow-xl bg-white/95 backdrop-blur" data-testid="hospital-bar-chart-card">
        <CardHeader className="border-b border-purple-100 bg-gradient-to-r from-purple-50 to-pink-50">
          <CardTitle className="text-xl font-semibold text-purple-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>
            Hospital-wise Cases & Charges
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {hospitalBarData.length === 0 ? (
            <div className="text-center py-12 text-slate-500">No data available</div>
          ) : (
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={hospitalBarData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" stroke="#64748B" style={{ fontSize: '12px' }} />
                <YAxis stroke="#64748B" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Bar dataKey="cases" fill="#93C5FD" name="Cases" radius={[8, 8, 0, 0]} />
                <Bar dataKey="charges" fill="#86EFAC" name="Charges" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Department-wise Analysis */}
      <Card className="border-purple-200 shadow-xl bg-white/95 backdrop-blur" data-testid="department-bar-chart-card">
        <CardHeader className="border-b border-purple-100 bg-gradient-to-r from-violet-50 to-purple-50">
          <CardTitle className="text-xl font-semibold text-violet-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>
            Department-wise Cases & Charges
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {departmentBarData.length === 0 ? (
            <div className="text-center py-12 text-slate-500">No data available</div>
          ) : (
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={departmentBarData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" stroke="#64748B" style={{ fontSize: '11px' }} />
                <YAxis stroke="#64748B" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Bar dataKey="cases" fill="#8B5CF6" name="Cases" radius={[8, 8, 0, 0]} />
                <Bar dataKey="charges" fill="#EC4899" name="Charges" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-purple-200 shadow-xl bg-white/95 backdrop-blur" data-testid="hospital-pie-chart-card">
          <CardHeader className="border-b border-purple-100 bg-gradient-to-r from-blue-50 to-cyan-50">
            <CardTitle className="text-xl font-semibold text-blue-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>
              Cases Distribution by Hospital
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {hospitalPieData.length === 0 ? (
              <div className="text-center py-12 text-slate-500">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={hospitalPieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {hospitalPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-purple-200 shadow-xl bg-white/95 backdrop-blur" data-testid="procedure-pie-chart-card">
          <CardHeader className="border-b border-purple-100 bg-gradient-to-r from-green-50 to-emerald-50">
            <CardTitle className="text-xl font-semibold text-green-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>
              Procedure Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {procedurePieData.length === 0 ? (
              <div className="text-center py-12 text-slate-500">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={procedurePieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {procedurePieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Department Pie Chart and Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-purple-200 shadow-xl bg-white/95 backdrop-blur" data-testid="department-pie-chart-card">
          <CardHeader className="border-b border-purple-100 bg-gradient-to-r from-violet-50 to-purple-50">
            <CardTitle className="text-xl font-semibold text-violet-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>
              Cases Distribution by Department
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {departmentPieData.length === 0 ? (
              <div className="text-center py-12 text-slate-500">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={departmentPieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {departmentPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={DEPT_COLORS[index % DEPT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-purple-200 shadow-xl bg-white/95 backdrop-blur" data-testid="department-summary-table-card">
          <CardHeader className="border-b border-purple-100 bg-gradient-to-r from-violet-50 to-purple-50">
            <CardTitle className="text-xl font-semibold text-violet-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>
              Department-wise Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {departmentBarData.length === 0 ? (
              <div className="p-8 text-center text-slate-500">No data available</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gradient-to-r from-violet-500 to-purple-500 text-white">
                      <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                        Department
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                        Cases
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                        Charges
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {departmentBarData.map((dept, index) => (
                      <tr
                        key={index}
                        className="border-b border-slate-100 table-row-hover"
                        data-testid={`department-row-${index}`}
                      >
                        <td className="py-3 px-4 text-slate-700 font-medium">{dept.name}</td>
                        <td className="py-3 px-4 text-slate-700">{dept.cases}</td>
                        <td className="py-3 px-4 text-slate-700">
                          ₹{dept.charges.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-purple-200 shadow-xl bg-white/95 backdrop-blur" data-testid="daily-trend-line-chart-card">
        <CardHeader className="border-b border-purple-100 bg-gradient-to-r from-orange-50 to-amber-50">
          <CardTitle className="text-xl font-semibold text-orange-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>
            Daily Trend - Cases & Charges
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {dailyLineData.length === 0 ? (
            <div className="text-center py-12 text-slate-500">No data available</div>
          ) : (
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={dailyLineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" stroke="#64748B" style={{ fontSize: '12px' }} />
                <YAxis stroke="#64748B" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Line type="monotone" dataKey="cases" stroke="#FDA4AF" strokeWidth={3} name="Cases" dot={{ r: 5, fill: '#FDA4AF' }} />
                <Line
                  type="monotone"
                  dataKey="charges"
                  stroke="#C4B5FD"
                  strokeWidth={3}
                  name="Charges"
                  dot={{ r: 5, fill: '#C4B5FD' }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="border-purple-200 shadow-xl bg-white/95 backdrop-blur" data-testid="hospital-summary-table-card">
        <CardHeader className="border-b border-purple-100 bg-gradient-to-r from-pink-50 to-rose-50">
          <CardTitle className="text-xl font-semibold text-pink-900" style={{ fontFamily: 'Plus Jakarta Sans' }}>
            Hospital-wise Summary Table
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {hospitalBarData.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No data available</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-pink-500 to-rose-500 text-white">
                    <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                      Hospital Name
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                      Total Cases
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                      Total Charges
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider">
                      Avg Charge/Case
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {hospitalBarData.map((hospital, index) => (
                    <tr
                      key={index}
                      className="border-b border-slate-100 table-row-hover"
                      data-testid={`hospital-row-${index}`}
                    >
                      <td className="py-3 px-4 text-slate-700 font-medium">{hospital.name}</td>
                      <td className="py-3 px-4 text-slate-700">{hospital.cases}</td>
                      <td className="py-3 px-4 text-slate-700">
                        ₹{hospital.charges.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        ₹{(hospital.charges / hospital.cases).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Reports;
