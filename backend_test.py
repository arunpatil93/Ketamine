#!/usr/bin/env python3
import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any

class AnaesthesiaAPITester:
    def __init__(self, base_url="https://medical-records-app-7.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.created_record_id = None

    def log_test(self, name: str, success: bool, details: str = ""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test_name": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        status = "✅" if success else "❌"
        print(f"{status} {name}")
        if details:
            print(f"   {details}")

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Dict = None, headers: Dict = None) -> tuple[bool, Dict]:
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        default_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            default_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            default_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers, timeout=10)

            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text}

            details = f"Status: {response.status_code}"
            if not success:
                details += f" (Expected: {expected_status})"
                if response_data:
                    details += f" | Response: {json.dumps(response_data)[:100]}"

            self.log_test(name, success, details)
            return success, response_data

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_authentication(self):
        """Test login functionality"""
        print("\n🔐 Testing Authentication...")
        
        # Test with correct password
        success, response = self.run_test(
            "Login with correct password",
            "POST",
            "auth/login",
            200,
            data={"password": "admin123"}
        )
        
        if success and response.get('success') and response.get('token'):
            self.token = response['token']
            return True
        
        # Test with wrong password
        self.run_test(
            "Login with wrong password",
            "POST", 
            "auth/login",
            401,
            data={"password": "wrongpassword"}
        )
        
        return success

    def test_records_crud(self):
        """Test complete CRUD operations on records"""
        print("\n📝 Testing Records CRUD...")
        
        # Create a new record
        test_record = {
            "hospital_name": "Test General Hospital",
            "patient": {
                "name": "John Doe",
                "age": 45,
                "gender": "Male"
            },
            "date": "2024-08-15",
            "procedure": "General Surgery",
            "anaesthesia_given": "General Anaesthesia",
            "charges": 15000.0
        }
        
        success, response = self.run_test(
            "Create new record",
            "POST",
            "records",
            200,
            data=test_record
        )
        
        if success and response.get('id'):
            self.created_record_id = response['id']
        else:
            return False
        
        # Get all records
        success, response = self.run_test(
            "Get all records",
            "GET",
            "records",
            200
        )
        
        if not success:
            return False
        
        # Get specific record
        success, response = self.run_test(
            f"Get record by ID",
            "GET",
            f"records/{self.created_record_id}",
            200
        )
        
        if not success:
            return False
        
        # Update record
        update_data = {
            "charges": 18000.0,
            "procedure": "Updated Surgery"
        }
        
        success, response = self.run_test(
            "Update record",
            "PUT",
            f"records/{self.created_record_id}",
            200,
            data=update_data
        )
        
        if not success:
            return False
        
        # Test search functionality (get records with filters)
        success, response = self.run_test(
            "Search records by hospital",
            "GET",
            "records?hospital_name=Test",
            200
        )
        
        return success

    def test_reports(self):
        """Test reports functionality"""
        print("\n📊 Testing Reports...")
        
        # Get current month report
        current_year = datetime.now().year
        current_month = datetime.now().month
        
        success, response = self.run_test(
            f"Get monthly report",
            "GET",
            f"reports/monthly?year={current_year}&month={current_month}",
            200
        )
        
        if not success:
            return False
        
        # Test PDF export
        success, response = self.run_test(
            "Export PDF report",
            "GET", 
            f"reports/export-pdf?year={current_year}&month={current_month}",
            200
        )
        
        return success

    def cleanup(self):
        """Clean up test data"""
        print("\n🧹 Cleaning up test data...")
        
        if self.created_record_id:
            self.run_test(
                "Delete test record",
                "DELETE",
                f"records/{self.created_record_id}",
                200
            )

    def run_all_tests(self):
        """Run complete test suite"""
        print(f"🚀 Starting AnaesthesiFlow API Tests - {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"📡 Testing against: {self.base_url}")
        
        # Test authentication first
        if not self.test_authentication():
            print("❌ Authentication failed - stopping tests")
            return False
        
        # Test CRUD operations
        if not self.test_records_crud():
            print("❌ Records CRUD tests failed")
            return False
        
        # Test reports
        if not self.test_reports():
            print("❌ Reports tests failed")
            return False
        
        # Cleanup
        self.cleanup()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests passed: {self.tests_passed}/{self.tests_run}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        # Print failed tests
        failed_tests = [t for t in self.test_results if not t['success']]
        if failed_tests:
            print(f"\n❌ Failed Tests:")
            for test in failed_tests:
                print(f"  - {test['test_name']}: {test['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = AnaesthesiaAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())