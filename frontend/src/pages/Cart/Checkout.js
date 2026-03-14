import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';

function Checkout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [notes, setNotes] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    addressLine1: '',
    addressLine2: '',
    city: '',
    stateProvince: '',
    postalCode: '',
    country: 'Bangladesh',
    isDefault: false
  });

  // Redirect if not authenticated
  useEffect(() => {
    if (!user) {
      toast.error('Please log in to checkout');
      navigate('/login');
    }
  }, [user, navigate]);

  // Fetch cart items
  const { data: cartData, isLoading: cartLoading } = useQuery(
    'cart',
    async () => {
      const response = await axios.get('/cart');
      return response.data;
    }
  );

  // Fetch shipping addresses
  const { data: addressData, isLoading: addressLoading } = useQuery(
    'shipping-addresses',
    async () => {
      const response = await axios.get('/orders/addresses/list');
      return response.data;
    }
  );

  const cartItems = cartData?.data?.items || [];
  const addresses = addressData?.data?.addresses || [];
  const totalAmount = cartItems.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);

  // Set default address on load
  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const defaultAddr = addresses.find(addr => addr.is_default) || addresses[0];
      setSelectedAddressId(defaultAddr.address_id.toString());
    }
  }, [addresses, selectedAddressId]);

  // Add new address mutation
  const addAddressMutation = useMutation(
    async (addressData) => {
      const response = await axios.post('/orders/addresses', addressData);
      return response.data;
    },
    {
      onSuccess: (data) => {
        queryClient.invalidateQueries('shipping-addresses');
        setSelectedAddressId(data.data.addressId.toString());
        setShowAddressForm(false);
        setNewAddress({
          addressLine1: '',
          addressLine2: '',
          city: '',
          stateProvince: '',
          postalCode: '',
          country: 'Bangladesh',
          isDefault: false
        });
        toast.success('Address added successfully!');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to add address');
      }
    }
  );

  // Place order mutation
  const placeOrderMutation = useMutation(
    async (orderData) => {
      console.log('Sending order data:', orderData);
      const response = await axios.post('/orders', orderData);
      return response.data;
    },
    {
      onSuccess: (data) => {
        console.log('Order success:', data);
        toast.success('Order placed successfully!');
        queryClient.invalidateQueries('cart');
        navigate('/orders');
      },
      onError: (error) => {
        console.error('Order error:', error);
        console.error('Error response:', error.response?.data);
        const message = error.response?.data?.message || 'Failed to place order';
        toast.error(message);
      }
    }
  );

  const handleAddAddress = (e) => {
    e.preventDefault();
    addAddressMutation.mutate(newAddress);
  };

  const handlePlaceOrder = () => {
    if (!selectedAddressId) {
      toast.error('Please select a shipping address');
      return;
    }

    if (cartItems.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    if (!user) {
      toast.error('Please log in to place order');
      navigate('/login');
      return;
    }

    console.log('Placing order with:', {
      shippingAddressId: parseInt(selectedAddressId),
      notes: notes.trim() || undefined,
      user: user,
      cartItems: cartItems.length
    });

    placeOrderMutation.mutate({
      shippingAddressId: parseInt(selectedAddressId),
      notes: notes.trim() || undefined
    });
  };

  if (cartLoading || addressLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-8"></div>
          <div className="space-y-4">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Checkout</h1>
          <p className="text-gray-600 mb-6">Your cart is empty</p>
          <button
            onClick={() => navigate('/items')}
            className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700"
          >
            Browse Items
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

      <div className="lg:grid lg:grid-cols-12 lg:gap-x-12">
        {/* Checkout Form */}
        <div className="lg:col-span-7">
          {/* Shipping Address */}
          <div className="mb-8">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Shipping Address</h2>
            
            {addresses.length === 0 ? (
              <div className="text-center py-6 border-2 border-dashed border-gray-300 rounded-lg">
                <p className="text-gray-500 mb-4">No shipping addresses found</p>
                <button
                  onClick={() => setShowAddressForm(true)}
                  className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
                >
                  Add Address
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {addresses.map((address) => (
                  <div
                    key={address.address_id}
                    className={`border rounded-lg p-4 cursor-pointer ${
                      selectedAddressId === address.address_id.toString()
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-300'
                    }`}
                    onClick={() => setSelectedAddressId(address.address_id.toString())}
                  >
                    <div className="flex items-start">
                      <input
                        type="radio"
                        name="address"
                        value={address.address_id}
                        checked={selectedAddressId === address.address_id.toString()}
                        onChange={() => setSelectedAddressId(address.address_id.toString())}
                        className="mt-1 mr-3"
                      />
                      <div>
                        <p className="font-medium">{address.address_line1}</p>
                        {address.address_line2 && <p>{address.address_line2}</p>}
                        <p>{address.city}, {address.state_province} {address.postal_code}</p>
                        <p>{address.country}</p>
                        {address.is_default && (
                          <span className="inline-block bg-green-100 text-green-800 text-xs px-2 py-1 rounded mt-2">
                            Default
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                
                <button
                  onClick={() => setShowAddressForm(true)}
                  className="w-full border-2 border-dashed border-gray-300 rounded-lg p-4 text-gray-500 hover:border-gray-400 hover:text-gray-600"
                >
                  + Add New Address
                </button>
              </div>
            )}

            {/* Add Address Form */}
            {showAddressForm && (
              <div className="mt-6 bg-gray-50 p-6 rounded-lg">
                <h3 className="text-lg font-medium mb-4">Add New Address</h3>
                <form onSubmit={handleAddAddress} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address Line 1 *
                    </label>
                    <input
                      type="text"
                      required
                      value={newAddress.addressLine1}
                      onChange={(e) => setNewAddress({...newAddress, addressLine1: e.target.value})}
                      className="w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address Line 2
                    </label>
                    <input
                      type="text"
                      value={newAddress.addressLine2}
                      onChange={(e) => setNewAddress({...newAddress, addressLine2: e.target.value})}
                      className="w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddress.city}
                        onChange={(e) => setNewAddress({...newAddress, city: e.target.value})}
                        className="w-full border border-gray-300 rounded-md px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        State/Province *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddress.stateProvince}
                        onChange={(e) => setNewAddress({...newAddress, stateProvince: e.target.value})}
                        className="w-full border border-gray-300 rounded-md px-3 py-2"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Postal Code *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddress.postalCode}
                        onChange={(e) => setNewAddress({...newAddress, postalCode: e.target.value})}
                        className="w-full border border-gray-300 rounded-md px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Country *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddress.country}
                        onChange={(e) => setNewAddress({...newAddress, country: e.target.value})}
                        className="w-full border border-gray-300 rounded-md px-3 py-2"
                      />
                    </div>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isDefault"
                      checked={newAddress.isDefault}
                      onChange={(e) => setNewAddress({...newAddress, isDefault: e.target.checked})}
                      className="mr-2"
                    />
                    <label htmlFor="isDefault" className="text-sm text-gray-700">
                      Set as default address
                    </label>
                  </div>
                  <div className="flex space-x-3">
                    <button
                      type="submit"
                      disabled={addAddressMutation.isLoading}
                      className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50"
                    >
                      {addAddressMutation.isLoading ? 'Adding...' : 'Add Address'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(false)}
                      className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* Order Notes */}
          <div className="mb-8">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Order Notes (Optional)</h2>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any special instructions for your order..."
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
            />
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <div className="bg-gray-50 rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Order Summary</h2>
            
            <div className="space-y-3 mb-6">
              {cartItems.map((item) => (
                <div key={item.item_id} className="flex justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <p className="text-sm font-medium">
                    ৳{(parseFloat(item.price) * item.quantity).toLocaleString('en-BD')}
                  </p>
                </div>
              ))}
            </div>

            <div className="border-t pt-4 mb-6">
              <div className="flex justify-between text-base font-medium">
                <p>Total</p>
                <p>৳{totalAmount.toLocaleString('en-BD')}</p>
              </div>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={placeOrderMutation.isLoading || !selectedAddressId}
              className="w-full bg-primary-600 text-white py-3 px-4 rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {placeOrderMutation.isLoading ? 'Placing Order...' : 'Place Order'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
