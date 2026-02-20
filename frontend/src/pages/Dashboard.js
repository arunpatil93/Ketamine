import { useState, useEffect } from 'react';
import axios from 'axios';
import { Activity, FileText, DollarSign, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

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

  useEffect(() => {
    fetchDashboardData();
  }, []);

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

      setRecentRecords(records.slice(0, 5));
      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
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
      <div>
        <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Plus Jakarta Sans' }}>
          Dashboard
        </h1>
        <p className="text-purple-100">Welcome back! Here's an overview of your anaesthesia records.</p>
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
            Recent Records
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {recentRecords.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No records found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Serial
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Hospital
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Patient
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Procedure
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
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
                      <td className="py-3 px-4 text-slate-700">{record.hospital_name}</td>
                      <td className="py-3 px-4 text-slate-700">{record.patient.name}</td>
                      <td className="py-3 px-4 text-slate-700">{record.date}</td>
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
    </div>
  );
};

export default Dashboard;
