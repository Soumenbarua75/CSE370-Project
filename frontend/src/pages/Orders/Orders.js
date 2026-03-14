import React, { useState, useEffect } from 'react';
import { useQuery } from 'react-query';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { formatCurrency, formatDate } from '../../utils/helpers';

function Orders() {
  const [selectedStatus, setSelectedStatus] = useState('all');

  const { data: orders, isLoading, error } = useQuery('orders', async () => {
    const response = await axios.get('/orders');
    return response.data.data.orders;
  });

  const filteredOrders = orders?.filter(order => 
    selectedStatus === 'all' || order.order_status === selectedStatus
  ) || [];

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return 'bg-yellow-100 text-yellow-800';
      case 'Processing': return 'bg-blue-100 text-blue-800';
      case 'Shipped': return 'bg-purple-100 text-purple-800';
      case 'Delivered': return 'bg-green-100 text-green-800';
      case 'Cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">My Orders</h1>
          <p className="text-red-600">Failed to load orders. Please try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
        
        {/* Status Filter */}
        <div className="flex space-x-2">
          {['all', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                selectedStatus === status
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {status === 'all' ? 'All' : status}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-24 h-24 mx-auto mb-4 text-gray-400">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
          <p className="text-gray-500">
            {selectedStatus === 'all' 
              ? "You haven't placed any orders yet." 
              : `No orders with status "${selectedStatus}".`
            }
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredOrders.map((order) => (
            <div key={order.order_id} className="bg-white border border-gray-200 rounded-lg shadow-sm">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      Order #{order.order_id}
                    </h3>
                    <p className="text-sm text-gray-500">
                      Placed on {formatDate(order.order_date)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(order.order_status)}`}>
                      {order.order_status}
                    </span>
                    <p className="text-lg font-semibold text-gray-900 mt-1">
                      {formatCurrency(order.total_amount)}
                    </p>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Shipping Address</h4>
                      <div className="text-sm text-gray-600">
                        <p>{order.address_line1}</p>
                        {order.address_line2 && <p>{order.address_line2}</p>}
                        <p>{order.city}, {order.state_province} {order.postal_code}</p>
                        <p>{order.country}</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Order Details</h4>
                      <div className="text-sm text-gray-600">
                        <p><span className="font-medium">Items:</span> {order.item_count}</p>
                        <p><span className="font-medium">Payment:</span> {order.payment_status}</p>
                        {order.tracking_number && (
                          <p><span className="font-medium">Tracking:</span> {order.tracking_number}</p>
                        )}
                        {order.notes && (
                          <p><span className="font-medium">Notes:</span> {order.notes}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Timeline */}
                  <div className="mt-4 pt-4 border-t">
                    <div className="flex items-center space-x-4 text-sm">
                      <div className={`flex items-center ${order.order_date ? 'text-green-600' : 'text-gray-400'}`}>
                        <div className={`w-2 h-2 rounded-full mr-2 ${order.order_date ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                        Ordered
                      </div>
                      <div className="w-8 h-px bg-gray-300"></div>
                      <div className={`flex items-center ${order.shipped_date ? 'text-green-600' : 'text-gray-400'}`}>
                        <div className={`w-2 h-2 rounded-full mr-2 ${order.shipped_date ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                        Shipped
                      </div>
                      <div className="w-8 h-px bg-gray-300"></div>
                      <div className={`flex items-center ${order.delivered_date ? 'text-green-600' : 'text-gray-400'}`}>
                        <div className={`w-2 h-2 rounded-full mr-2 ${order.delivered_date ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                        Delivered
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Orders;
