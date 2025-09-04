'use client';
import React, { useState, useEffect } from 'react';
import { Table, Select, Button, Spin, message } from 'antd';
import { DownloadOutlined, MoreOutlined } from '@ant-design/icons';
import 'antd/dist/reset.css';

const { Option } = Select;

interface EmployeeData {
  id: number;
  name: string;
  email: string;
  position: string;
  department: string;
  salary: number;
  hireDate: string;
  [key: string]: any;
}

export default function MasterReport() {
  const [data, setData] = useState<EmployeeData[]>([]);
  const [filteredData, setFilteredData] = useState<EmployeeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  // Fallback data for demonstration
  const fallbackData = [
    {
      id: 1,
      name: 'John Doe',
      email: 'john@example.com',
      position: 'Software Engineer',
      department: 'Engineering',
      salary: 75000,
      hireDate: '2023-01-15',
    },
    {
      id: 2,
      name: 'Jane Smith',
      email: 'jane@example.com',
      position: 'Product Manager',
      department: 'Product',
      salary: 85000,
      hireDate: '2023-03-20',
    },
    {
      id: 3,
      name: 'Mike Johnson',
      email: 'mike@example.com',
      position: 'Designer',
      department: 'Design',
      salary: 70000,
      hireDate: '2024-02-10',
    }
  ];

  const applyFallbackData = () => {
    setData(fallbackData);
    setAvailableYears([2024, 2023]);
    setSelectedYear(2024);
    setFilteredData(fallbackData);
  };

  useEffect(() => {
    fetchEmployeeData();
  }, []);

  const fetchEmployeeData = async () => {
    try {
      setLoading(true);
      const response = await fetch('https://employeedatabase-1.onrender.com');
      if (!response.ok) {
        throw new Error('Failed to fetch data');
      }
      
      // Read response as text first, then try to parse as JSON
      const responseText = await response.text();
      
      // Check if API is just returning status message
      if (responseText.trim() === 'Employee API is running') {
        applyFallbackData();
        return;
      }
      
      let result;
      
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        throw new Error('API returned invalid JSON response');
      }
      
      // Handle different possible API response structures
      const employeeData = Array.isArray(result) ? result : result.data || result.employees || [];
      
      setData(employeeData);
      
      // Extract unique years from hire dates
      const years = employeeData
        .map((emp: EmployeeData) => {
          const hireDate = emp.hireDate || emp.hire_date || emp.joinDate || emp.createdAt;
          if (hireDate) {
            return new Date(hireDate).getFullYear();
          }
          return new Date().getFullYear(); // fallback to current year
        })
        .filter((year: number, index: number, arr: number[]) => arr.indexOf(year) === index)
        .sort((a: number, b: number) => b - a);
      
      setAvailableYears(years);
      
      // Set default year to the most recent
      if (years.length > 0) {
        setSelectedYear(years[0]);
        filterDataByYear(employeeData, years[0]);
      } else {
        setFilteredData(employeeData);
      }
    } catch (error) {
      message.error('Failed to load employee data');
      applyFallbackData();
    } finally {
      setLoading(false);
    }
  };

  const filterDataByYear = (employeeData: EmployeeData[], year: number) => {
    const filtered = employeeData.filter((emp: EmployeeData) => {
      const hireDate = emp.hireDate || emp.hire_date || emp.joinDate || emp.createdAt;
      if (hireDate) {
        return new Date(hireDate).getFullYear() === year;
      }
      return true;
    });
    setFilteredData(filtered);
  };

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    filterDataByYear(data, year);
  };

  const exportToCSV = () => {
    const headers = columns.map(col => col.title).join(',');
    const rows = filteredData.map(item => 
      columns.map(col => item[col.dataIndex] || '').join(',')
    );
    const csvContent = [headers, ...rows].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `master-report-${selectedYear}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
      fixed: 'left' as const,
    },
    {
      title: 'NAME',
      dataIndex: 'name',
      key: 'name',
      width: 150,
      fixed: 'left' as const,
    },
    {
      title: 'EMAIL',
      dataIndex: 'email',
      key: 'email',
      width: 200,
    },
    {
      title: 'POSITION',
      dataIndex: 'position',
      key: 'position',
      width: 150,
    },
    {
      title: 'DEPARTMENT',
      dataIndex: 'department',
      key: 'department',
      width: 120,
    },
    {
      title: 'SALARY',
      dataIndex: 'salary',
      key: 'salary',
      width: 120,
      render: (value: number) => value ? `$${value.toLocaleString()}` : 'N/A',
    },
    {
      title: 'HIRE DATE',
      dataIndex: 'hireDate',
      key: 'hireDate',
      width: 120,
      render: (value: string) => value ? new Date(value).toLocaleDateString() : 'N/A',
    },
  ];

  // Calculate summary statistics
  const totalEmployees = filteredData.length;
  const avgSalary = filteredData.length > 0 
    ? filteredData.reduce((sum, emp) => sum + (emp.salary || 0), 0) / filteredData.length 
    : 0;

  const summaryRow = {
    id: 'TOTAL',
    name: `${totalEmployees} employees`,
    email: '',
    position: '',
    department: '',
    salary: avgSalary,
    hireDate: '',
  };

  const tableData = [...filteredData, summaryRow];

  return (
    <div style={{ 
      padding: '24px', 
      backgroundColor: '#f5f5f5', 
      minHeight: '100vh' 
    }}>
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '16px',
        backgroundColor: 'white',
        padding: '16px 24px',
        borderRadius: '8px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>
            {totalEmployees} employees selected
          </h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Select
            value={selectedYear}
            onChange={handleYearChange}
            style={{ width: 100 }}
            placeholder="Year"
          >
            {availableYears.map(year => (
              <Option key={year} value={year}>
                {year}
              </Option>
            ))}
          </Select>
          <MoreOutlined style={{ fontSize: '20px', cursor: 'pointer' }} />
        </div>
      </div>

      {/* Main Report Container */}
      <div style={{ 
        backgroundColor: 'white',
        borderRadius: '8px',
        padding: '24px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        {/* Report Header */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '16px'
        }}>
          <h3 style={{ 
            margin: 0, 
            fontSize: '14px', 
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            MASTER REPORT
          </h3>
          <Button 
            icon={<DownloadOutlined />} 
            onClick={exportToCSV}
            style={{
              backgroundColor: '#1890ff',
              color: 'white',
              border: 'none',
              fontSize: '12px'
            }}
          >
            Export CSV
          </Button>
        </div>

        {/* Table */}
        <Spin spinning={loading}>
          <Table
            columns={columns}
            dataSource={tableData}
            rowKey="id"
            pagination={false}
            scroll={{ x: 'max-content', y: 400 }}
            bordered
            size="small"
            style={{
              '& .ant-table-thead > tr > th': {
                backgroundColor: '#4096ff',
                color: 'white',
                fontWeight: 600,
                fontSize: '11px',
                textAlign: 'center',
                letterSpacing: '0.5px',
                padding: '12px 8px'
              }
            }}
            rowClassName={(record) => 
              record.id === 'TOTAL' ? 'total-row' : ''
            }
          />
        </Spin>
      </div>

      <style jsx global>{`
        .ant-table-thead > tr > th {
          background-color: #4096ff !important;
          color: white !important;
          font-weight: 600 !important;
          font-size: 11px !important;
          text-align: center !important;
          letter-spacing: 0.5px !important;
          padding: 12px 8px !important;
          border-color: #1677ff !important;
        }
        
        .ant-table-tbody > tr > td {
          font-size: 12px;
          padding: 8px;
          border-color: #e8e8e8;
        }
        
        .total-row > td {
          background-color: #f0f0f0 !important;
          font-weight: 600 !important;
          border-top: 2px solid #d9d9d9 !important;
        }
        
        .ant-table-bordered .ant-table-thead > tr > th {
          border-color: #1677ff !important;
        }
        
        .ant-select-selector {
          border-radius: 4px !important;
        }
      `}</style>
    </div>
  );
}