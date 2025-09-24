import requests
import json
import sys

# Test JWT token validation
def test_jwt_token():
    # Get token from login
    login_url = "http://127.0.0.1:8000/api/token/"
    login_data = {
        "username": "seller",
        "password": "seller123"
    }
    
    print("1. Testing login...")
    response = requests.post(login_url, json=login_data)
    print(f"Login status: {response.status_code}")
    
    if response.status_code != 200:
        print(f"Login failed: {response.text}")
        return
    
    tokens = response.json()
    access_token = tokens.get("access")
    print(f"Access token received: {access_token[:50]}...")
    
    # Test seller products endpoint
    products_url = "http://127.0.0.1:8000/api/products/seller/products/"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json"
    }
    
    print("\n2. Testing seller products endpoint...")
    response = requests.get(products_url, headers=headers)
    print(f"Products status: {response.status_code}")
    print(f"Response: {response.text}")
    
    if response.status_code == 401:
        print("\n3. Debugging token validation...")
        # Test token validation endpoint
        test_url = "http://127.0.0.1:8000/api/products/test/"
        response = requests.get(test_url, headers=headers)
        print(f"Test endpoint status: {response.status_code}")
        print(f"Test response: {response.text}")

if __name__ == "__main__":
    test_jwt_token()
