import React from 'react';
import { useQuery } from 'react-query';
import axios from 'axios';
import { formatCurrency } from '../../utils/helpers';
import { 
  UsersIcon, 
  ShoppingBagIcon, 
  CurrencyDollarIcon, 
  ChartBarIcon,
  ClockIcon,
  TagIcon 
} from '@heroicons/react/24/outline';

function AdminDashboard() {
  const { data: dashboardData, isLoading, error } = useQuery('adminDashboard', async () => {
    const response = await axios.get('/admin/dashboard');
    return response.data.data;
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 bg-gray-200 rounded-lg"></div>
            <div className="h-64 bg-gray-200 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Admin Dashboard</h1>
          <p className="text-red-600">Failed to load dashboard data. Please try again.</p>
        </div>
      </div>
    );
  }

  const { stats, ordersByStatus, topCategories } = dashboardData;

  const metrics = [
    {
      title: 'Total Students',
      value: stats.totalStudents,
      icon: UsersIcon,
      color: 'bg-blue-500',
      change: null
    },
    {
      title: 'Total Orders',
      value: stats.totalOrders,
      icon: ShoppingBagIcon,
      color: 'bg-green-500',
      change: null
    },
    {
      title: 'Recent Orders',
      value: stats.recentOrders,
      icon: ClockIcon,
      color: 'bg-yellow-500',
      change: 'Last 30 days'
    },
    {
      title: 'Total Revenue',
      value: formatCurrency(stats.totalRevenue),
      icon: CurrencyDollarIcon,
      color: 'bg-purple-500',
      change: null
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-2">Overview of your marketplace performance</p>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {metrics.map((metric, index) => (
          <div key={index} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className={`${metric.color} rounded-md p-3`}>
                <metric.icon className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{metric.title}</p>
                <p className="text-2xl font-semibold text-gray-900">{metric.value}</p>
                {metric.change && (
                  <p className="text-xs text-gray-500 mt-1">{metric.change}</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts and Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Orders by Status */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <ChartBarIcon className="h-5 w-5 text-gray-400 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">Orders by Status</h3>
          </div>
          
          {ordersByStatus.length > 0 ? (
            <div className="space-y-3">
              {ordersByStatus.map((status, index) => {
                const total = ordersByStatus.reduce((sum, s) => sum + s.count, 0);
                const percentage = total > 0 ? (status.count / total * 100).toFixed(1) : 0;
                
                const getStatusColor = (statusName) => {
                  switch (statusName) {
                    case 'Pending': return 'bg-yellow-500';
                    case 'Processing': return 'bg-blue-500';
                    case 'Shipped': return 'bg-purple-500';
                    case 'Delivered': return 'bg-green-500';
                    case 'Cancelled': return 'bg-red-500';
                    default: return 'bg-gray-500';
                  }
                };

                return (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className={`w-3 h-3 rounded-full ${getStatusColor(status.order_status)} mr-3`}></div>
                      <span className="text-sm font-medium text-gray-700">{status.order_status}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-sm text-gray-900 mr-2">{status.count}</span>
                      <span className="text-xs text-gray-500">({percentage}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No orders yet</p>
          )}
        </div>

        {/* Top Categories */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <TagIcon className="h-5 w-5 text-gray-400 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">Top Categories</h3>
          </div>
          
          {topCategories.length > 0 ? (
            <div className="space-y-3">
              {topCategories.map((category, index) => {
                const maxCount = Math.max(...topCategories.map(c => c.item_count));
                const percentage = maxCount > 0 ? (category.item_count / maxCount * 100) : 0;
                
                return (
                  <div key={index} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">{category.name}</span>
                      <span className="text-sm text-gray-900">{category.item_count} items</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No categories with items yet</p>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="/admin/students"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <UsersIcon className="h-8 w-8 text-blue-500 mr-3" />
            <div>
              <p className="font-medium text-gray-900">Manage Students</p>
              <p className="text-sm text-gray-500">View and manage student accounts</p>
            </div>
          </a>
          
          <a
            href="/admin/orders"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <ShoppingBagIcon className="h-8 w-8 text-green-500 mr-3" />
            <div>
              <p className="font-medium text-gray-900">Manage Orders</p>
              <p className="text-sm text-gray-500">Process and track orders</p>
            </div>
          </a>
          
          <a
            href="/admin/items"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <TagIcon className="h-8 w-8 text-purple-500 mr-3" />
            <div>
              <p className="font-medium text-gray-900">Manage Items</p>
              <p className="text-sm text-gray-500">Review and moderate listings</p>
            </div>
          </a>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
