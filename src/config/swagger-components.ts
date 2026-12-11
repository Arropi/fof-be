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
      ProductSizing: {
        type: "object",
        properties: {
          id: {
            type: "integer",
            example: 1,
          },
          size: {
            type: "string",
            example: "XL",
          },
          additional_price: {
            type: "number",
            nullable: true,
            example: 5000,
          },
        },
      },
      ProductSummary: {
        type: "object",
        properties: {
          id: {
            type: "integer",
            example: 1,
          },
          name: {
            type: "string",
            example: "Jersey Home Contingen 2026",
          },
          price: {
            type: "number",
            example: 175000,
          },
          thumbnail_url: {
            type: "string",
            example: "https://cdn.example.com/jerseys/home-thumb.webp",
          },
          image_url: {
            type: "array",
            items: {
              type: "string",
            },
            example: [
              "https://cdn.example.com/jerseys/home-front.webp",
              "https://cdn.example.com/jerseys/home-back.webp",
            ],
          },
        },
      },
      ProductDetail: {
        type: "object",
        properties: {
          id: {
            type: "integer",
            example: 1,
          },
          name: {
            type: "string",
            example: "Jersey Home Contingen 2026",
          },
          description: {
            type: "string",
            example: "Jersey resmi kontingen berbahan dry-fit premium.",
          },
          price: {
            type: "number",
            example: 175000,
          },
          shirts: {
            type: "boolean",
            example: true,
          },
          long_sleeve: {
            type: "boolean",
            example: true,
          },
          thumbnail_url: {
            type: "string",
            example: "https://cdn.example.com/jerseys/home-thumb.webp",
          },
          image_url: {
            type: "array",
            items: {
              type: "string",
            },
            example: [
              "https://cdn.example.com/jerseys/home-front.webp",
              "https://cdn.example.com/jerseys/home-back.webp",
            ],
          },
          sizings: {
            type: "array",
            items: {
              $ref: "#/components/schemas/ProductSizing",
            },
          },
        },
      },
      ProductCreateInput: {
        type: "object",
        required: [
          "name",
          "description",
          "price",
          "thumbnail_url",
          "image_url",
        ],
        properties: {
          name: {
            type: "string",
            example: "Jersey Home Contingen 2026",
          },
          description: {
            type: "string",
            example: "Jersey resmi kontingen berbahan dry-fit premium.",
          },
          price: {
            type: "number",
            example: 175000,
          },
          shirts: {
            type: "boolean",
            example: true,
          },
          long_sleeve: {
            type: "boolean",
            example: true,
          },
          thumbnail_url: {
            type: "string",
            example: "https://cdn.example.com/jerseys/home-thumb.webp",
          },
          image_url: {
            type: "array",
            items: {
              type: "string",
            },
            example: [
              "https://cdn.example.com/jerseys/home-front.webp",
              "https://cdn.example.com/jerseys/home-back.webp",
            ],
          },
          sizings: {
            type: "array",
            items: {
              type: "object",
              required: ["size"],
              properties: {
                size: {
                  type: "string",
                  example: "XXL",
                },
                additional_price: {
                  type: "number",
                  nullable: true,
                  example: 5000,
                },
              },
            },
          },
        },
      },
      ProductPatchInput: {
        type: "object",
        properties: {
          name: {
            type: "string",
          },
          description: {
            type: "string",
          },
          price: {
            type: "number",
          },
          shirts: {
            type: "boolean",
          },
          long_sleeve: {
            type: "boolean",
          },
          thumbnail_url: {
            type: "string",
          },
          image_url: {
            type: "array",
            items: {
              type: "string",
            },
          },
          sizings: {
            type: "array",
            items: {
              type: "object",
              required: ["size"],
              properties: {
                size: {
                  type: "string",
                },
                additional_price: {
                  type: "number",
                  nullable: true,
                },
              },
            },
          },
        },
      },
      CartItem: {
        type: "object",
        properties: {
          id: {
            type: "integer",
            example: 1,
          },
          user_id: {
            type: "integer",
            example: 2,
          },
          product_id: {
            type: "integer",
            example: 1,
          },
          product_name: {
            type: "string",
            example: "Jersey Home Contingen 2026",
          },
          product_price: {
            type: "number",
            example: 175000,
          },
          thumbnail_url: {
            type: "string",
            example: "https://cdn.example.com/jerseys/home-thumb.webp",
          },
          long_sleeve: {
            type: "boolean",
            example: true,
          },
          include_shirt: {
            type: "boolean",
            example: false,
          },
          jersey_size: {
            type: "string",
            example: "XXL",
          },
          jersey_name: {
            type: "string",
            example: "BUDI",
          },
          jersey_number: {
            type: "integer",
            example: 10,
          },
          quantity: {
            type: "integer",
            example: 2,
          },
          size_additional_price: {
            type: "number",
            example: 5000,
          },
          unit_price: {
            type: "number",
            example: 180000,
          },
          subtotal: {
            type: "number",
            example: 360000,
          },
        },
      },
      CartItemInput: {
        type: "object",
        required: [
          "product_id",
          "jersey_size",
          "jersey_name",
          "jersey_number",
        ],
        properties: {
          product_id: {
            type: "integer",
            example: 1,
          },
          long_sleeve: {
            type: "boolean",
            default: false,
            example: true,
          },
          include_shirt: {
            type: "boolean",
            default: false,
            example: false,
          },
          jersey_size: {
            type: "string",
            example: "XXL",
          },
          jersey_name: {
            type: "string",
            example: "BUDI",
          },
          jersey_number: {
            type: "integer",
            example: 10,
          },
          quantity: {
            type: "integer",
            default: 1,
            example: 2,
          },
        },
      },
      CartItemPatchInput: {
        type: "object",
        properties: {
          product_id: {
            type: "integer",
          },
          long_sleeve: {
            type: "boolean",
          },
          include_shirt: {
            type: "boolean",
          },
          jersey_size: {
            type: "string",
          },
          jersey_name: {
            type: "string",
          },
          jersey_number: {
            type: "integer",
          },
          quantity: {
            type: "integer",
          },
        },
      },
      ProfilePatchInput: {
        type: "object",
        properties: {
          full_name: {
            type: "string",
            example: "Budi Santoso",
          },
          phone_number: {
            type: "string",
            example: "081234567890",
          },
        },
      },
      ProfileSetPasswordInput: {
        type: "object",
        required: ["new_password"],
        properties: {
          current_password: {
            type: "string",
            description:
              "Required when the user already has a password; validated against the previous password",
            example: "oldpassword123",
          },
          new_password: {
            type: "string",
            minLength: 8,
            example: "newpassword123",
          },
          confirm_password: {
            type: "string",
            example: "newpassword123",
          },
        },
      },
      CheckoutInput: {
        type: "object",
        properties: {
          cart_ids: {
            type: "array",
            items: {
              type: "integer",
            },
            description:
              "Optional list of cart item IDs to checkout. Omit to checkout all cart items.",
            example: [1, 2],
          },
          notes: {
            type: "string",
            example: "Tolong cetak nama kapital semua",
          },
          item_notes: {
            type: "object",
            additionalProperties: {
              type: "string",
            },
            description: "Optional per-cart-item notes keyed by cart_id",
          },
        },
      },
      AdminUpdateOrderStatusInput: {
        type: "object",
        required: ["status"],
        properties: {
          status: {
            type: "string",
            enum: [
              "waiting_payment",
              "waiting_verification",
              "accepted",
              "ready_for_pickup",
              "completed",
              "rejected",
              "cancelled",
            ],
            example: "accepted",
          },
          reject_reason: {
            type: "string",
            description: "Required when status is rejected",
            example: "Bukti transfer buram / nominal tidak sesuai",
          },
        },
      },
      OrderItem: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          order_id: { type: "integer", example: 1 },
          product_id: { type: "integer", example: 1 },
          product_name: {
            type: "string",
            example: "Jersey Home Contingen 2026",
          },
          product_price: { type: "number", example: 175000 },
          thumbnail_url: {
            type: "string",
            example: "https://cdn.example.com/jerseys/home-thumb.webp",
          },
          long_sleeve: { type: "boolean", example: true },
          include_shirt: { type: "boolean", example: false },
          jersey_size: { type: "string", example: "XXL" },
          jersey_name: { type: "string", example: "BUDI" },
          jersey_number: { type: "integer", example: 10 },
          notes: { type: "string", nullable: true },
          quantity: { type: "integer", example: 2 },
          size_additional_price: { type: "number", example: 5000 },
          unit_price: { type: "number", example: 180000 },
          subtotal: { type: "number", example: 360000 },
        },
      },
      OrderLog: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          order_id: { type: "integer", example: 1 },
          created_by: {
            type: "string",
            enum: ["user", "admin", "system"],
            example: "user",
          },
          status: {
            type: "string",
            enum: [
              "waiting_payment",
              "waiting_verification",
              "accepted",
              "ready_for_pickup",
              "completed",
              "rejected",
              "cancelled",
            ],
            example: "waiting_payment",
          },
          created_at: { type: "string", format: "date-time" },
        },
      },
      Order: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          user_id: { type: "integer", example: 2 },
          redeem_code: { type: "string", example: "ISIP-7K4M-9P2X" },
          status: {
            type: "string",
            enum: [
              "waiting_payment",
              "waiting_verification",
              "accepted",
              "ready_for_pickup",
              "completed",
              "rejected",
              "cancelled",
            ],
            example: "waiting_payment",
          },
          total_price: { type: "number", example: 360000 },
          evidence_link: { type: "string", nullable: true },
          reject_reason: { type: "string", nullable: true },
          created_at: { type: "string", format: "date-time" },
          updated_at: { type: "string", format: "date-time" },
          items: {
            type: "array",
            items: { $ref: "#/components/schemas/OrderItem" },
          },
          logs: {
            type: "array",
            items: { $ref: "#/components/schemas/OrderLog" },
          },
        },
      },
      Pagination: {
        type: "object",
        properties: {
          page: { type: "integer", example: 1 },
          limit: { type: "integer", example: 10 },
          total_items: { type: "integer", example: 42 },
          total_pages: { type: "integer", example: 5 },
          has_next_page: { type: "boolean", example: true },
          has_prev_page: { type: "boolean", example: false },
        },
      },
      Sponsor: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          name: { type: "string", example: "Sponsor Utama" },
          url_image: {
            type: "string",
            nullable: true,
            example: "https://cdn.example.com/sponsors/main.webp",
          },
        },
      },
      SponsorInput: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string", example: "Sponsor Utama" },
          url_image: {
            type: "string",
            nullable: true,
            description: "Optional Cloudflare R2 / public image URL",
            example: "https://cdn.example.com/sponsors/main.webp",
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
      NotFound: {
        description: "Not found - Resource does not exist",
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
