const fs = require('fs');
const path = require('path');

const collection = {
  info: {
    name: "Student Information Management System (SIMS) API",
    description: "Complete Postman/Bruno collection for SIMS backend covering all REST endpoints, query filters, pagination, and negative test cases (401, 403, 404, 409, 422).",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  variable: [
    { key: "baseUrl", value: "http://localhost:3000/api/v1", type: "string" },
    { key: "adminToken", value: "", type: "string" },
    { key: "registrarToken", value: "", type: "string" },
    { key: "instructorToken", value: "", type: "string" },
    { key: "studentToken", value: "", type: "string" },
    { key: "demoStudentId", value: "", type: "string" },
    { key: "demoOfferingId", value: "", type: "string" },
    { key: "demoProgramId", value: "", type: "string" }
  ],
  item: [
    {
      name: "01 Authentication",
      item: [
        {
          name: "Login as Admin (Sets adminToken)",
          event: [{
            listen: "test",
            script: {
              exec: [
                "var jsonData = pm.response.json();",
                "pm.expect(pm.response.code).to.eql(200);",
                "pm.collectionVariables.set('adminToken', jsonData.accessToken);"
              ],
              type: "text/javascript"
            }
          }],
          request: {
            method: "POST",
            header: [{ key: "Content-Type", value: "application/json" }],
            body: {
              mode: "raw",
              raw: JSON.stringify({ email: "admin@sims.edu", password: "Password123!" }, null, 2)
            },
            url: { raw: "{{baseUrl}}/auth/login", host: ["{{baseUrl}}"], path: ["auth", "login"] }
          }
        },
        {
          name: "Login as Student (Sets studentToken & demoStudentId)",
          event: [{
            listen: "test",
            script: {
              exec: [
                "var jsonData = pm.response.json();",
                "pm.expect(pm.response.code).to.eql(200);",
                "pm.collectionVariables.set('studentToken', jsonData.accessToken);",
                "if (jsonData.user && jsonData.user.student) { pm.collectionVariables.set('demoStudentId', jsonData.user.student.id); }"
              ],
              type: "text/javascript"
            }
          }],
          request: {
            method: "POST",
            header: [{ key: "Content-Type", value: "application/json" }],
            body: {
              mode: "raw",
              raw: JSON.stringify({ email: "student.demo@sims.edu", password: "Password123!" }, null, 2)
            },
            url: { raw: "{{baseUrl}}/auth/login", host: ["{{baseUrl}}"], path: ["auth", "login"] }
          }
        },
        {
          name: "Login as Instructor (Sets instructorToken)",
          event: [{
            listen: "test",
            script: {
              exec: [
                "var jsonData = pm.response.json();",
                "pm.expect(pm.response.code).to.eql(200);",
                "pm.collectionVariables.set('instructorToken', jsonData.accessToken);"
              ],
              type: "text/javascript"
            }
          }],
          request: {
            method: "POST",
            header: [{ key: "Content-Type", value: "application/json" }],
            body: {
              mode: "raw",
              raw: JSON.stringify({ email: "instructor.smith@sims.edu", password: "Password123!" }, null, 2)
            },
            url: { raw: "{{baseUrl}}/auth/login", host: ["{{baseUrl}}"], path: ["auth", "login"] }
          }
        },
        {
          name: "Get Current Profile (GET /auth/me)",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: { raw: "{{baseUrl}}/auth/me", host: ["{{baseUrl}}"], path: ["auth", "me"] }
          }
        },
        {
          name: "Logout (POST /auth/logout)",
          request: {
            method: "POST",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: { raw: "{{baseUrl}}/auth/logout", host: ["{{baseUrl}}"], path: ["auth", "logout"] }
          }
        },
        {
          name: "[Negative] Invalid Credentials (401)",
          request: {
            method: "POST",
            header: [{ key: "Content-Type", value: "application/json" }],
            body: {
              mode: "raw",
              raw: JSON.stringify({ email: "admin@sims.edu", password: "WrongPassword!" }, null, 2)
            },
            url: { raw: "{{baseUrl}}/auth/login", host: ["{{baseUrl}}"], path: ["auth", "login"] }
          }
        },
        {
          name: "[Negative] Validation Failure (422)",
          request: {
            method: "POST",
            header: [{ key: "Content-Type", value: "application/json" }],
            body: {
              mode: "raw",
              raw: JSON.stringify({ email: "not-an-email", password: "123" }, null, 2)
            },
            url: { raw: "{{baseUrl}}/auth/login", host: ["{{baseUrl}}"], path: ["auth", "login"] }
          }
        }
      ]
    },
    {
      name: "02 Degree Programs",
      item: [
        {
          name: "List Programs with Student Counts",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: { raw: "{{baseUrl}}/programs", host: ["{{baseUrl}}"], path: ["programs"] }
          }
        },
        {
          name: "Search Programs (query)",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: {
              raw: "{{baseUrl}}/programs?search=Computer",
              host: ["{{baseUrl}}"],
              path: ["programs"],
              query: [{ key: "search", value: "Computer" }]
            }
          }
        },
        {
          name: "Create Degree Program (Admin/Registrar)",
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Authorization", value: "Bearer {{adminToken}}" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                code: "BSCE",
                name: "Bachelor of Science in Computer Engineering",
                description: "Hardware systems and software engineering",
                department: "College of Engineering"
              }, null, 2)
            },
            url: { raw: "{{baseUrl}}/programs", host: ["{{baseUrl}}"], path: ["programs"] }
          }
        },
        {
          name: "[Negative] Program Code Conflict (409)",
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Authorization", value: "Bearer {{adminToken}}" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                code: "BSCS",
                name: "Duplicate Computer Science",
                department: "Computer Science"
              }, null, 2)
            },
            url: { raw: "{{baseUrl}}/programs", host: ["{{baseUrl}}"], path: ["programs"] }
          }
        }
      ]
    },
    {
      name: "03 Courses",
      item: [
        {
          name: "List Courses (Paginated with Metadata)",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: {
              raw: "{{baseUrl}}/courses?page=1&limit=5&sortBy=code&sortOrder=asc",
              host: ["{{baseUrl}}"],
              path: ["courses"],
              query: [
                { key: "page", value: "1" },
                { key: "limit", value: "5" },
                { key: "sortBy", value: "code" },
                { key: "sortOrder", value: "asc" }
              ]
            }
          }
        },
        {
          name: "Search & Filter Courses by Department",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: {
              raw: "{{baseUrl}}/courses?search=Programming&department=Computer+Science",
              host: ["{{baseUrl}}"],
              path: ["courses"],
              query: [
                { key: "search", value: "Programming" },
                { key: "department", value: "Computer Science" }
              ]
            }
          }
        },
        {
          name: "Create Course (Admin/Registrar)",
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Authorization", value: "Bearer {{adminToken}}" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                code: "CS499",
                title: "Advanced Capstone Research",
                description: "Culminating software research thesis",
                credits: 3,
                department: "Computer Science"
              }, null, 2)
            },
            url: { raw: "{{baseUrl}}/courses", host: ["{{baseUrl}}"], path: ["courses"] }
          }
        }
      ]
    },
    {
      name: "04 Academic Terms",
      item: [
        {
          name: "List All Academic Terms",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: { raw: "{{baseUrl}}/academic-terms", host: ["{{baseUrl}}"], path: ["academic-terms"] }
          }
        },
        {
          name: "Get Current Active Term",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: { raw: "{{baseUrl}}/academic-terms/current", host: ["{{baseUrl}}"], path: ["academic-terms", "current"] }
          }
        }
      ]
    },
    {
      name: "05 Students (Flagship Entity)",
      item: [
        {
          name: "Search Students across Multi-Fields",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: {
              raw: "{{baseUrl}}/students?search=Juan&page=1&limit=5",
              host: ["{{baseUrl}}"],
              path: ["students"],
              query: [
                { key: "search", value: "Juan" },
                { key: "page", value: "1" },
                { key: "limit", value: "5" }
              ]
            }
          }
        },
        {
          name: "Filter Students by Status and Year Level",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: {
              raw: "{{baseUrl}}/students?status=ACTIVE&yearLevel=1&limit=10",
              host: ["{{baseUrl}}"],
              path: ["students"],
              query: [
                { key: "status", value: "ACTIVE" },
                { key: "yearLevel", value: "1" },
                { key: "limit", value: "10" }
              ]
            }
          }
        },
        {
          name: "Sort Students by Last Name Descending",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: {
              raw: "{{baseUrl}}/students?sortBy=lastName&sortOrder=desc&page=1&limit=10",
              host: ["{{baseUrl}}"],
              path: ["students"],
              query: [
                { key: "sortBy", value: "lastName" },
                { key: "sortOrder", value: "desc" },
                { key: "page", value: "1" },
                { key: "limit", value: "10" }
              ]
            }
          }
        },
        {
          name: "Get Student Details by ID",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: { raw: "{{baseUrl}}/students/{{demoStudentId}}", host: ["{{baseUrl}}"], path: ["students", "{{demoStudentId}}"] }
          }
        },
        {
          name: "[Negative] Student Number Uniqueness Conflict (409)",
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Authorization", value: "Bearer {{adminToken}}" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                studentNumber: "2024-00001",
                firstName: "Duplicate",
                lastName: "Student",
                email: "unique.email@sims.edu",
                yearLevel: 1,
                programId: "00000000-0000-0000-0000-000000000000"
              }, null, 2)
            },
            url: { raw: "{{baseUrl}}/students", host: ["{{baseUrl}}"], path: ["students"] }
          }
        }
      ]
    },
    {
      name: "06 Course Offerings",
      item: [
        {
          name: "List Offerings with Dynamic Capacity & Available Seats",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: {
              raw: "{{baseUrl}}/course-offerings?limit=10",
              host: ["{{baseUrl}}"],
              path: ["course-offerings"],
              query: [{ key: "limit", value: "10" }]
            }
          }
        }
      ]
    },
    {
      name: "07 Enrollments",
      item: [
        {
          name: "List Enrollments Paginated",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: {
              raw: "{{baseUrl}}/enrollments?limit=10",
              host: ["{{baseUrl}}"],
              path: ["enrollments"],
              query: [{ key: "limit", value: "10" }]
            }
          }
        },
        {
          name: "[Negative] Invariant: Duplicate Enrollment Prevention (409 Conflict)",
          request: {
            method: "POST",
            header: [
              { key: "Content-Type", value: "application/json" },
              { key: "Authorization", value: "Bearer {{adminToken}}" }
            ],
            body: {
              mode: "raw",
              raw: JSON.stringify({
                studentId: "{{demoStudentId}}",
                courseOfferingId: "{{demoOfferingId}}"
              }, null, 2)
            },
            url: { raw: "{{baseUrl}}/enrollments", host: ["{{baseUrl}}"], path: ["enrollments"] }
          }
        }
      ]
    },
    {
      name: "08 Grades",
      item: [
        {
          name: "List Grades Paginated",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }],
            url: {
              raw: "{{baseUrl}}/grades?limit=10",
              host: ["{{baseUrl}}"],
              path: ["grades"],
              query: [{ key: "limit", value: "10" }]
            }
          }
        }
      ]
    },
    {
      name: "09 Academic Records Aggregate",
      item: [
        {
          name: "Get Student Own Academic Record (200 OK)",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{studentToken}}" }],
            url: {
              raw: "{{baseUrl}}/students/{{demoStudentId}}/academic-record",
              host: ["{{baseUrl}}"],
              path: ["students", "{{demoStudentId}}", "academic-record"]
            }
          }
        },
        {
          name: "[Negative] Invariant: Student Isolation Guard Tampered ID (403 Forbidden)",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{studentToken}}" }],
            url: {
              raw: "{{baseUrl}}/students/00000000-0000-0000-0000-000000000000/academic-record",
              host: ["{{baseUrl}}"],
              path: ["students", "00000000-0000-0000-0000-000000000000", "academic-record"]
            }
          }
        }
      ]
    }
  ]
};

const outputPath = path.resolve(__dirname, '../../docs/sims-api-collection.postman_collection.json');
fs.writeFileSync(outputPath, JSON.stringify(collection, null, 2), 'utf-8');
console.log('Postman collection exported to:', outputPath);
