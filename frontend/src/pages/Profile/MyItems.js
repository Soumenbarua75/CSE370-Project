import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { 
  PencilIcon, 
  TrashIcon, 
  EyeIcon,
  PlusIcon 
} from '@heroicons/react/24/outline';

function MyItems() {
  const [includeUnavailable, setIncludeUnavailable] = useState(false);
  const queryClient = useQueryClient();

  // Fetch user's items
  const { data: itemsData, isLoading, error } = useQuery(
    ['myItems', includeUnavailable],
    async () => {
      const response = await axios.get(`/items/my-items/list?includeUnavailable=${includeUnavailable}`);
      return response.data.data.items;
    }
  );

  // Delete item mutation
  const deleteItemMutation = useMutation(
    async (itemId) => {
      const response = await axios.delete(`/items/${itemId}`);
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Item deleted successfully');
        queryClient.invalidateQueries('myItems');
      },
      onError: (error) => {
        const message = error.response?.data?.message || 'Failed to delete item';
        toast.error(message);
      }
    }
  );

  const handleDeleteItem = (itemId, itemName) => {
    if (window.confirm(`Are you sure you want to delete "${itemName}"?`)) {
      deleteItemMutation.mutate(itemId);
    }
  };

  const getConditionColor = (condition) => {
    switch (condition) {
      case 'New': return 'bg-green-100 text-green-800';
      case 'Like New': return 'bg-blue-100 text-blue-800';
      case 'Used': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-200 rounded-lg"></div>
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
          <h1 className="text-3xl font-bold text-gray-900 mb-4">My Items</h1>
          <p className="text-red-600">Failed to load your items. Please try again.</p>
        </div>
      </div>
    );
  }

  const items = itemsData || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">My Items</h1>
        <Link
          to="/items/add"
          className="btn-primary flex items-center"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Add New Item
        </Link>
      </div>

      {/* Filter Toggle */}
      <div className="mb-6">
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={includeUnavailable}
            onChange={(e) => setIncludeUnavailable(e.target.checked)}
            className="rounded border-gray-300 text-primary-600 shadow-sm focus:border-primary-300 focus:ring focus:ring-primary-200 focus:ring-opacity-50"
          />
          <span className="ml-2 text-sm text-gray-600">
            Show unavailable items
          </span>
        </label>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-24 h-24 mx-auto mb-4 text-gray-400">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No items yet</h3>
          <p className="text-gray-500 mb-4">
            You haven't listed any items for sale yet.
          </p>
          <Link
            to="/items/add"
            className="btn-primary"
          >
            List Your First Item
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div key={item.item_id} className="bg-white rounded-lg shadow-md overflow-hidden">
              {/* Item Image */}
              <div className="h-48 bg-gray-200 relative">
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
                
                {/* Status Badge */}
                {!item.is_available && (
                  <div className="absolute top-2 left-2">
                    <span className="bg-red-600 text-white px-2 py-1 text-xs font-medium rounded">
                      Unavailable
                    </span>
                  </div>
                )}
              </div>

              {/* Item Details */}
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-semibold text-gray-900 truncate">
                    {item.name}
                  </h3>
                  <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getConditionColor(item.condition_type)}`}>
                    {item.condition_type}
                  </span>
                </div>

                <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                  {item.description}
                </p>

                <div className="flex justify-between items-center mb-2">
                  <span className="text-lg font-bold text-gray-900">
                    {formatCurrency(item.price)}
                  </span>
                  <span className="text-sm text-gray-500">
                    {item.category_name}
                  </span>
                </div>

                <div className="flex justify-between items-center mb-4">
                  <span className="text-sm text-gray-500">
                    Qty: {item.quantity_available}
                  </span>
                  <span className="text-sm text-gray-500">
                    {formatDate(item.created_at)}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-2">
                  <Link
                    to={`/items/${item.item_id}`}
                    className="flex-1 btn-outline text-sm flex items-center justify-center"
                  >
                    <EyeIcon className="h-4 w-4 mr-1" />
                    View
                  </Link>
                  <Link
                    to={`/items/${item.item_id}/edit`}
                    className="flex-1 btn-outline text-sm flex items-center justify-center"
                  >
                    <PencilIcon className="h-4 w-4 mr-1" />
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDeleteItem(item.item_id, item.name)}
                    disabled={deleteItemMutation.isLoading}
                    className="flex-1 bg-red-600 text-white px-3 py-2 rounded-md text-sm hover:bg-red-700 disabled:opacity-50 flex items-center justify-center"
                  >
                    <TrashIcon className="h-4 w-4 mr-1" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyItems;
