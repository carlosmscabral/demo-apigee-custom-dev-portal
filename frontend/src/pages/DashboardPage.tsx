import React from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Plus, AppWindow, BarChart3, Key } from 'lucide-react';

import { useAuth } from '../contexts/AuthContext';

export const DashboardPage = () => {
  const { user, claims } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex justify-between items-center mb-8">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <h1 className="text-2xl font-bold text-gray-900">Developer Dashboard</h1>
            {claims?.status && (
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${claims.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                }`}>
                {claims.status.toUpperCase()}
              </span>
            )}
          </div>
          <p className="text-gray-600">Welcome back, {user?.displayName || user?.email}</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create New App
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <StatCard title="Total Calls" value="1.2M" change="+12%" icon={<BarChart3 className="h-6 w-6 text-primary" />} />
        <StatCard title="Active Apps" value="3" change="0" icon={<AppWindow className="h-6 w-6 text-secondary" />} />
        <StatCard title="Errors (24h)" value="0.01%" change="-0.02%" icon={<Key className="h-6 w-6 text-yellow-500" />} />
      </div>

      <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Apps</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Card key={i} hoverEffect className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-gray-100 rounded-lg">
                <AppWindow className="h-6 w-6 text-gray-600" />
              </div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Active
              </span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Payment App {i}</h3>
            <p className="text-sm text-gray-500 mb-4">Created on Nov 25, 2025</p>
            <div className="flex justify-between items-center pt-4 border-t border-gray-100">
              <span className="text-xs text-gray-500">Client ID: ...8a92</span>
              <Button variant="ghost" size="sm">Manage</Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

const StatCard = ({ title, value, change, icon }: { title: string, value: string, change: string, icon: React.ReactNode }) => (
  <Card className="p-6">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-sm font-medium text-gray-500">{title}</h3>
      {icon}
    </div>
    <div className="flex items-baseline">
      <p className="text-2xl font-semibold text-gray-900">{value}</p>
      <span className={`ml-2 text-sm font-medium ${change.startsWith('+') ? 'text-green-600' : 'text-gray-500'}`}>
        {change}
      </span>
    </div>
  </Card>
);
