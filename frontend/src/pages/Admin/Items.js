import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-hot-toast';
import { PencilIcon, TrashIcon, EyeIcon } from '@heroicons/react/24/outline';
import axios from 'axios';

function AdminItems() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Fetch all items
  const { data: itemsData, isLoading: itemsLoading, error } = useQuery(
    ['admin-items', searchQuery, categoryFilter],
    async () => {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (categoryFilter) params.append('categoryId', categoryFilter);
      params.append('limit', '100'); // Show more items for admin
      
      const response = await axios.get(`/admin/items?${params.toString()}`);
      return response.data;
    }
  );

  // Fetch categories for filter
  const { data: categoriesData } = useQuery(
    'categories',
    async () => {
      const response = await axios.get('/items/categories/list');
      return response.data;
    }
  );

  // Delete item mutation
  const deleteItemMutation = useMutation(
    async (itemId) => {
      const response = await axios.delete(`/admin/items/${itemId}`);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('admin-items');
        toast.success('Item deleted successfully!');
      },
      onError: () => {
        toast.error('Failed to delete item');
      }
    }
  );

  const items = itemsData?.data?.items || [];
  const categories = categoriesData?.data?.categories || [];

  const handleSearch = (e) => {
    e.preventDefault();
  };

  const handleDeleteItem = (itemId, itemName) => {
    if (window.confirm(`Are you sure you want to delete "${itemName}"?`)) {
      deleteItemMutation.mutate(itemId);
    }
  };

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Manage Items</h1>
          <p className="text-red-600">Error loading items. Please try again later.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-3xl font-bold text-gray-900">Manage Items</h1>
          <p className="mt-2 text-sm text-gray-700">
            View and manage all items listed on The Student Market
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-8 bg-white p-6 rounded-lg shadow">
        <form onSubmit={handleSearch} className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-gray-700">
              Search Items
            </label>
            <input
              type="text"
              id="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
              placeholder="Item name, description..."
            />
          </div>

          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700">
              Category
            </label>
            <select
              id="category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category.category_id} value={category.category_id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full bg-primary-600 border border-transparent rounded-md shadow-sm py-2 px-4 text-sm font-medium text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {/* Items List */}
      <div className="mt-8">
        {itemsLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white p-6 rounded-lg shadow">
                <div className="flex items-center space-x-4">
                  <div className="bg-gray-200 h-16 w-16 rounded"></div>
                  <div className="flex-1 space-y-2">
                    <div className="bg-gray-200 h-4 rounded w-3/4"></div>
                    <div className="bg-gray-200 h-4 rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500 text-lg">No items found matching your criteria.</p>
            <p className="text-gray-400 mt-2">Try adjusting your search or filters.</p>
          </div>
        ) : (
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {items.map((item) => (
                <li key={item.item_id}>
                  <div className="px-4 py-4 flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-16 w-16">
                        <img
                          className="h-16 w-16 rounded-lg object-cover"
                          src={item.image_url || '/images/placeholder.jpg'}
                          alt={item.name}
                          onError={(e) => {
                            e.target.src = '/images/placeholder.jpg';
                          }}
                        />
                      </div>
                      <div className="ml-4 flex-1">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{item.name}</p>
                            <p className="text-sm text-gray-500 mt-1 line-clamp-1">{item.description}</p>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center text-sm text-gray-500">
                          <span className="font-medium text-lg text-gray-900">
                            ৳{parseFloat(item.price).toLocaleString('en-BD')}
                          </span>
                          <span className="mx-2">•</span>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            item.condition_type === 'New' 
                              ? 'bg-green-100 text-green-800'
                              : item.condition_type === 'Like New'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {item.condition_type}
                          </span>
                          <span className="mx-2">•</span>
                          <span>{item.category_name}</span>
                          <span className="mx-2">•</span>
                          <span>by {item.seller_name}</span>
                          <span className="mx-2">•</span>
                          <span>Qty: {item.quantity_available}</span>
                        </div>
                        <div className="mt-1 text-xs text-gray-400">
                          Added: {new Date(item.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    
                    {/* Actions */}
                    <div className="flex items-center space-x-2">
                      <a
                        href={`/items/${item.item_id}`}
                        className="text-gray-400 hover:text-gray-500"
                        title="View Item"
                      >
                        <EyeIcon className="h-5 w-5" />
                      </a>
                      <button
                        onClick={() => handleDeleteItem(item.item_id, item.name)}
                        className="text-red-400 hover:text-red-500"
                        title="Delete Item"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Results Summary */}
        {!itemsLoading && items.length > 0 && (
          <div className="mt-4 text-sm text-gray-500 text-center">
            Showing {items.length} items
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminItems;
