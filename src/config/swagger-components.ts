export const swaggerComponents = {
  components: {
    schemas: {
      User: {
        type: "object",
        properties: {
          id: {
            type: "integer",
            example: 1,
          },
          email: {
            type: "string",
            format: "email",
            example: "athlete@example.com",
          },
          full_name: {
            type: "string",
            example: "Budi Santoso",
          },
          phone_number: {
            type: "string",
            nullable: true,
            example: "081234567890",
          },
          provider: {
            type: "string",
            enum: ["credentials", "google"],
            example: "credentials",
          },
          role: {
            type: "string",
            enum: ["user", "admin"],
            example: "user",
          },
          email_verified: {
            type: "boolean",
            example: true,
          },
          image: {
            type: "string",
            nullable: true,
            example: "https://lh3.googleusercontent.com/a/example",
          },
          need_password: {
            type: "boolean",
            example: false,
          },
          created_at: {
            type: "string",
            format: "date-time",
          },
          updated_at: {
            type: "string",
            format: "date-time",
          },
        },
      },
      UserSession: {
        type: "object",
        properties: {
          id: {
            type: "integer",
            example: 1,
          },
          user_id: {
            type: "integer",
            example: 1,
          },
          session_token: {
            type: "string",
          },
          refresh_token: {
            type: "string",
            nullable: true,
          },
          expires_at: {
            type: "string",
            format: "date-time",
          },
        },
      },
      AuthResponse: {
        type: "object",
        properties: {
          message: {
            type: "string",
            example: "Login successfully",
          },
          user: {
            $ref: "#/components/schemas/User",
          },
          session: {
            $ref: "#/components/schemas/UserSession",
          },
          access_token: {
            type: "string",
          },
          refresh_token: {
            type: "string",
            nullable: true,
          },
          need_password: {
            type: "boolean",
            description:
              "True when user signed in via Google and has not set a credentials password yet",
            example: false,
          },
          account_linked: {
            type: "boolean",
            description:
              "True when Google login linked to an existing credentials account",
            example: false,
          },
        },
      },
      Error: {
        type: "object",
        properties: {
          message: {
            type: "string",
          },
          error_code: {
            type: "string",
          },
        },
      },
    },
    responses: {
      BadRequest: {
        description: "Bad request - Invalid input or validation error",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/Error",
            },
          },
        },
      },
      Unauthorized: {
        description: "Unauthorized - Invalid credentials or expired session",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/Error",
            },
          },
        },
      },
      Forbidden: {
        description: "Forbidden - Insufficient permissions",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/Error",
            },
          },
        },
      },
      Conflict: {
        description: "Conflict - Resource already exists",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/Error",
            },
          },
        },
      },
      InternalServerError: {
        description: "Internal server error",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/Error",
            },
          },
        },
      },
    },
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        description: "Enter your session access_token",
      },
    },
  },
};
