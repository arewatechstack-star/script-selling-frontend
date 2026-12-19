# Sayen-Script Marketplace

Sayen-Script kasuwa ce ta zamani don gano ayyukan bincike da shirye-shiryen kwamfuta, tare da biyan kuɗi cikin aminci da saukarwa cikin sauƙi.

openapi: 3.0.0

info:
title: API Documentation
version: 1.0.0
description: Production-ready API Documentation
contact:
name: API Support

servers:

- url: http://localhost:3001/api/v1
  description: Local development server
- url: https://project-hub-server-xntc.onrender.com
  description: Production server

tags:

- name: Auth
- name: Users
- name: Collections
- name: Projects
- name: Payments

paths:

# ---------- AUTH ----------

/auth/login:
post:
tags: [Auth]
summary: Login user
description: Authenticate user and return JWT token
requestBody:
required: true
content:
application/json:
schema:
$ref: "#/components/schemas/LoginRequest"
              example:
                email: user@app.com
                password: 123456
      responses:
        200:
          $ref: "#/components/responses/SuccessAuth"
400:
$ref: "#/components/responses/BadRequest"

# ---------- USERS ----------

# ---------- COLLECTIONS ----------

/collections:
get:
tags: [Collections]
summary: Get all collections
security: - bearerAuth: []
responses:
200:
description: List of collections
content:
application/json:
schema:
type: object
properties:
collections:
type: array
items:
$ref: "#/components/schemas/Collection"

    post:
      tags: [Collections]
      summary: Create collection
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/CollectionCreate"
      responses:
        201:
          description: Collection created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Collection"

/collections/{id}:
get:
tags: [Collections]
summary: Get collection by ID
security: - bearerAuth: []
parameters: - name: id
in: path
required: true
schema:
type: string
responses:
200:
description: Single collection
content:
application/json:
schema:
$ref: "#/components/schemas/Collection"
        404:
          description: Collection not found
    patch:
      tags: [Collections]
      summary: Update collection
      security:
        - bearerAuth: []
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      requestBody:
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/CollectionUpdate"
responses:
200:
description: Collection updated
content:
application/json:
schema:
$ref: "#/components/schemas/Collection"
delete:
tags: [Collections]
summary: Delete collection
security: - bearerAuth: []
parameters: - name: id
in: path
required: true
schema:
type: string
responses:
204:
description: Collection deleted

# ---------- PROJECTS ----------

/projects:
get:
tags: [Projects]
summary: Get all projects
security: - bearerAuth: []
responses:
200:
description: List of projects
content:
application/json:
schema:
type: object
properties:
projects:
type: array
items:
$ref: "#/components/schemas/Project"
    post:
      tags: [Projects]
      summary: Create project
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          multipart/form-data:
            schema:
              $ref: "#/components/schemas/ProjectCreate"
responses:
201:
description: Project created
content:
application/json:
schema:
$ref: "#/components/schemas/Project"

/projects/{id}:
get:
tags: [Projects]
summary: Get project by ID
security: - bearerAuth: []
parameters: - name: id
in: path
required: true
schema:
type: string
responses:
200:
description: Single project
content:
application/json:
schema:
$ref: "#/components/schemas/Project"
        404:
          description: Project not found
    patch:
      tags: [Projects]
      summary: Update project
      security:
        - bearerAuth: []
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      requestBody:
        content:
          multipart/form-data:
            schema:
              $ref: "#/components/schemas/ProjectUpdate"
responses:
200:
description: Project updated
content:
application/json:
schema:
$ref: "#/components/schemas/Project"
    delete:
      tags: [Projects]
      summary: Delete project
      security:
        - bearerAuth: []
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      responses:
        204:
          description: Project deleted
  /payments/initialize:
    post:
      tags: [Payments]
      summary: Initialize a payment
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/PaymentInitializeRequest"
responses:
201:
description: Payment initialized successfully
content:
application/json:
schema:
type: object
properties:
success:
type: boolean
payment:
$ref: "#/components/schemas/Payment"
                  authorizationUrl:
                    type: string
                  message:
                    type: string
        400:
          $ref: "#/components/responses/BadRequest"
401:
$ref: "#/components/responses/Unauthorized"

/payments/verify/{reference}:
get:
tags: [Payments]
summary: Verify a payment by reference
security: - bearerAuth: []
parameters: - name: reference
in: path
required: true
schema:
type: string
responses:
200:
description: Payment verification result
content:
application/json:
schema:
type: object
properties:
success:
type: boolean
payment:
$ref: "#/components/schemas/Payment"
                  paystackData:
                    type: object
                  message:
                    type: string
        400:
          $ref: "#/components/responses/BadRequest"
401:
$ref: "#/components/responses/Unauthorized"
404:
description: Payment not found

/payments:
get:
tags: [Payments]
summary: Get current user's payments
security: - bearerAuth: []
responses:
200:
description: List of user payments
content:
application/json:
schema:
type: object
properties:
success:
type: boolean
payments:
type: array
items:
$ref: "#/components/schemas/Payment"
        401:
          $ref: "#/components/responses/Unauthorized"

/users:
get:
tags: [Users]
summary: Get all users (Admin only)
security: - bearerAuth: []
parameters: - $ref: "#/components/parameters/page"
        - $ref: "#/components/parameters/limit"
responses:
200:
$ref: "#/components/responses/UserList"
        401:
          $ref: "#/components/responses/Unauthorized"
post:
tags: [Users]
summary: Create user
requestBody:
required: true
content:
application/json:
schema:
$ref: "#/components/schemas/UserCreate"
            example:
              name: John Doe
              email: johndoe@app.com
              password: 123456
              phone: "+1234567890"
      responses:
        201:
          $ref: "#/components/responses/UserSingle"

/users/{id}:
get:
tags: [Users]
summary: Get user by ID (Admin only)
security: - bearerAuth: []
parameters: - name: id
in: path
required: true
schema:
type: string
responses:
200:
$ref: "#/components/responses/UserSingle"
        404:
          description: User not found
    patch:
      tags: [Users]
      summary: Update user (Admin only)
      security:
        - bearerAuth: []
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      requestBody:
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/UserUpdate"
responses:
200:
$ref: "#/components/responses/UserSingle"
delete:
tags: [Users]
summary: Delete user (Admin only)
security: - bearerAuth: []
parameters: - name: id
in: path
required: true
schema:
type: string
responses:
204:
description: User deleted

/users/me:
get:
tags: [Users]
summary: Get current user
security: - bearerAuth: []
responses:
200:
$ref: "#/components/responses/UserSingle"

components:
securitySchemes:
bearerAuth:
type: http
scheme: bearer
bearerFormat: JWT

parameters:
page:
name: page
in: query
schema:
type: integer
default: 1
limit:
name: limit
in: query
schema:
type: integer
default: 10

schemas:
LoginRequest:
type: object
required: [email, password]
properties:
email:
type: string
password:
type: string
example:
email: user@app.com
password: 123456

    AuthResponse:
      type: object
      properties:
        success:
          type: boolean
        token:
          type: string

    User:
      type: object
      properties:
        _id:
          type: string
        name:
          type: string
        email:
          type: string
        isActive:
          type: boolean
        role:
          type: string
          enum: [admin, user]
      example:
        _id: "60c72b2f9b1e8e001c8e4b8a"
        name: John Doe
        email: johndoe@app.com
        isActive: true
        role: user

    UserCreate:
      type: object
      required: [name, email, password]
      properties:
        name:
          type: string
        email:
          type: string
        password:
          type: string
      example:
        name: John Doe
        email: johndoe@app.com
        password: 123456

    UserUpdate:
      type: object
      properties:
        name:
          type: string
        email:
          type: string
        password:
          type: string
        isActive:
          type: boolean
        role:
          type: string
          enum: [admin, user]
      example:
        name: John Doe
        email: johndoe@app.com
        password: 123456
        isActive: true
        role: user

    Collection:
      type: object
      properties:
        _id:
          type: string
        name:
          type: string
      example:
        _id: "60c72b2f9b1e8e001c8e4b8b"
        name: My Collection

    CollectionCreate:
      type: object
      required: [name]
      properties:
        name:
          type: string
      example:
        name: My Collection

    CollectionUpdate:
      type: object
      properties:
        name:
          type: string
      example:
        name: Updated Collection

    Project:
      type: object
      properties:
        _id:
          type: string
        title:
          type: string
        driveUrl:
          type: string
        collections:
          type: array
          items:
            type: string
      example:
        _id: "60c72b2f9b1e8e001c8e4b8c"
        title: Project X
        driveUrl: "https://drive.google.com/xyz"
        collections: ["collection1", "collection2"]

    ProjectCreate:
      type: object
      required: [title]
      properties:
        title:
          type: string
        driveUrl:
          type: string
          description: Optional URL if the file was already uploaded externally
        collections:
          type: array
          items:
            type: string
        document:
          type: string
          format: binary
          description: PDF or DOCX file upload
      example:
        title: Project X
        driveUrl: "https://drive.google.com/xyz"
        collections: ["collection1", "collection2"]

    ProjectUpdate:
      type: object
      properties:
        title:
          type: string
        driveUrl:
          type: string
          description: Optional URL if the file was already uploaded externally
        collections:
          type: array
          items:
            type: string
        document:
          type: string
          format: binary
          description: Optional PDF or DOCX replacement file
      example:
        title: Updated Project
        driveUrl: "https://drive.google.com/updated"
        collections: ["collection1"]

    Payment:
      type: object
      properties:
        _id:
          type: string
        user:
          type: string
        email:
          type: string
        amount:
          type: number
        currency:
          type: string
        reference:
          type: string
        accessCode:
          type: string
          nullable: true
        authorizationUrl:
          type: string
          nullable: true
        channel:
          type: string
          nullable: true
        status:
          type: string
          enum: [pending, success, failed, abandoned]
        metadata:
          type: object
          nullable: true
        provider:
          type: string
        rawResponse:
          type: object
          nullable: true
      example:
        _id: "60c72b2f9b1e8e001c8e4b8d"
        user: "60c72b2f9b1e8e001c8e4b8a"
        email: user@app.com
        amount: 2500
        currency: NGN
        reference: project_hub_8b5a1dc4f75dfcbb9ece7c3a
        accessCode: "0x8de7d7f"
        authorizationUrl: "https://checkout.paystack.com/abc123"
        channel: "card"
        status: pending
        provider: paystack

    PaymentInitializeRequest:
      type: object
      required: [email, amount]
      properties:
        email:
          type: string
        amount:
          type: number
        currency:
          type: string
          default: NGN
        callback_url:
          type: string
        channels:
          type: array
          items:
            type: string
        metadata:
          type: object
      example:
        email: user@app.com
        amount: 2500
        currency: NGN
        callback_url: http://localhost:3000/payments/callback
        channels: [card]
        metadata:
          projectId: "project_123"

responses:
SuccessAuth:
description: Successful authentication
content:
application/json:
schema:
type: object
properties:
success:
type: boolean
token:
type: string
user:
$ref: "#/components/schemas/User"
example:
success: true
token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjYwYzcyYjJmOWIxZThlMDAxYzhlNGI4YSIsImlhdCI6MTYyMzQ1NjAwMH0.sflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
user:
_id: "60c72b2f9b1e8e001c8e4b8a"
name: John Doe
email: johndoe@app.com
isActive: true
role: user

    BadRequest:
      description: Bad request
      content:
        application/json:
          schema:
            type: object
            properties:
              error:
                type: string
              message:
                type: string

    Unauthorized:
      description: Unauthorized
      content:
        application/json:
          schema:
            type: object
            properties:
              error:
                type: string
              message:
                type: string

    UserSingle:
      description: Single user response
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/User"

    UserList:
      description: User list response
      content:
        application/json:
          schema:
            type: object
            properties:
              users:
                type: array
                items:
                  $ref: "#/components/schemas/User"
              total:
                type: integer
              page:
                type: integer
              limit:
                type: integer

Build Sayen-Script as a secure marketplace based on the provided documentation.

The system should have two main sections:

1. User Dashboard

Users should be able to:

Register and log in to their accounts.

Browse digital products including source code, software scripts, digital tools, templates, and research projects.

Search and filter projects by category, department, technology, or project title.

View detailed information about each project before purchasing.

See the project price and description.

Click a Buy Now button to purchase a project.

Payment Process

When a user clicks on a project and chooses to purchase it:

Redirect the user to Flutterwave Checkout.

Process the payment securely through Flutterwave.

Verify the payment status after completion.

Only grant access to the project after successful payment.

Once payment is successful, generate and expose a secure download URL for the purchased project.

The download URL should be protected and accessible only to the user who purchased the project.

Users should also have a dashboard where they can view:

Their purchased projects.

Payment history.

Download links for purchased projects.

Account information.

2. Admin Dashboard

Create a secure and fully functional Admin Dashboard where the administrator can manage the entire platform.

The admin should be able to:

Project Management

Add new digital products such as source code, software scripts, digital tools, templates, and research projects.

Edit existing projects.

Delete projects.

Upload project files.

Set project titles, descriptions, categories, departments, technologies, and prices.

Manage project availability and status.

User Management

View all registered users.

View user details.

Manage or suspend users if necessary.

Payment Management

View all transactions.

Monitor successful and failed payments.

Verify Flutterwave payment records.

View payment details including transaction reference, amount, user, and purchased project.

Order Management

View all project purchases.

Track completed orders.

Manage customer access to purchased projects.

Security Requirements

Payment verification must be handled securely by the backend using Flutterwave APIs and webhooks.

Do not expose project download files publicly before payment.

Generate secure or signed download URLs after successful payment.

Prevent unauthorized users from downloading purchased projects.

Ensure users can only access projects they have successfully paid for.

Protect the Admin Dashboard with proper authentication and authorization.

Overall Goal

Create a modern, responsive, and user-friendly Sayen-Script marketplace where users can browse and purchase source code, software scripts, digital tools, templates, research projects, and other digital products securely.

The payment flow should work as follows:

Browse Product → View Product Details → Click Buy Now → Flutterwave Checkout → Payment Successful → Verify Payment → Unlock Secure Download Link

The Admin Dashboard should provide complete control over users, projects, payments, orders, and downloads.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fec64988-92d0-4e38-85a1-403c0487d2c2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
