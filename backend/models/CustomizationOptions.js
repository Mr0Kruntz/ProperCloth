import mongoose from "mongoose";

/**
 * CustomizationOptions Schema
 * Stores ALL available options for shirt customization
 * This is a single document that defines what choices users can make
 * Admin can update this to add/remove customization options
 */
const customizationOptionsSchema = new mongoose.Schema(
  {
    // COLLAR STYLES
    collars: [
      {
        name: {
          type: String,
          required: true,
          trim: true
        },
        code: {
          type: String,
          required: true,
          unique: true,
          uppercase: true
          // Example: "SPREAD", "BUTTON_DOWN"
        },
        description: {
          type: String,
          trim: true
        },
        image: {
          type: String
        },
        additionalPrice: {
          type: Number,
          default: 0,
          min: 0
        },
        isActive: {
          type: Boolean,
          default: true
        },
        isPopular: {
          type: Boolean,
          default: false
        }
      }
    ],

    // CUFF STYLES
    cuffs: [
      {
        name: {
          type: String,
          required: true,
          trim: true
        },
        code: {
          type: String,
          required: true,
          unique: true,
          uppercase: true
          // Example: "BARREL", "FRENCH"
        },
        description: {
          type: String,
          trim: true
        },
        image: {
          type: String
        },
        additionalPrice: {
          type: Number,
          default: 0,
          min: 0
        },
        requiresCufflinks: {
          type: Boolean,
          default: false
        },
        isActive: {
          type: Boolean,
          default: true
        }
      }
    ],

    // SLEEVE LENGTHS
    sleeves: [
      {
        name: {
          type: String,
          required: true,
          trim: true
        },
        code: {
          type: String,
          required: true,
          unique: true,
          uppercase: true
          // Example: "LONG", "SHORT"
        },
        description: {
          type: String,
          trim: true
        },
        image: {
          type: String
        },
        additionalPrice: {
          type: Number,
          default: 0,
          min: 0
        },
        isActive: {
          type: Boolean,
          default: true
        }
      }
    ],

    // FIT TYPES
    fits: [
      {
        name: {
          type: String,
          required: true,
          trim: true
        },
        code: {
          type: String,
          required: true,
          unique: true,
          uppercase: true
          // Example: "SLIM", "CLASSIC", "ATHLETIC"
        },
        description: {
          type: String,
          trim: true
        },
        image: {
          type: String
        },
        measurements: {
          chest: String,
          waist: String,
          shoulders: String
          // Descriptive text or size guide
        },
        additionalPrice: {
          type: Number,
          default: 0,
          min: 0
        },
        isActive: {
          type: Boolean,
          default: true
        },
        isPopular: {
          type: Boolean,
          default: false
        }
      }
    ],

    // POCKET STYLES
    pockets: [
      {
        name: {
          type: String,
          required: true,
          trim: true
        },
        code: {
          type: String,
          required: true,
          unique: true,
          uppercase: true
          // Example: "NO_POCKET", "SINGLE", "DOUBLE"
        },
        description: {
          type: String,
          trim: true
        },
        image: {
          type: String
        },
        additionalPrice: {
          type: Number,
          default: 0,
          min: 0
        },
        isActive: {
          type: Boolean,
          default: true
        }
      }
    ],

    // PLACKET STYLES (front button strip)
    plackets: [
      {
        name: {
          type: String,
          required: true,
          trim: true
        },
        code: {
          type: String,
          required: true,
          unique: true,
          uppercase: true
          // Example: "STANDARD", "HIDDEN", "FLY_FRONT"
        },
        description: {
          type: String,
          trim: true
        },
        image: {
          type: String
        },
        additionalPrice: {
          type: Number,
          default: 0,
          min: 0
        },
        isActive: {
          type: Boolean,
          default: true
        }
      }
    ],

    // BACK STYLES (yoke and pleat options)
    backStyles: [
      {
        name: {
          type: String,
          required: true,
          trim: true
        },
        code: {
          type: String,
          required: true,
          unique: true,
          uppercase: true
          // Example: "NO_PLEAT", "SIDE_PLEAT", "BOX_PLEAT"
        },
        description: {
          type: String,
          trim: true
        },
        image: {
          type: String
        },
        additionalPrice: {
          type: Number,
          default: 0,
          min: 0
        },
        isActive: {
          type: Boolean,
          default: true
        }
      }
    ],

    // BOTTOM STYLES (hem shape)
    bottomStyles: [
      {
        name: {
          type: String,
          required: true,
          trim: true
        },
        code: {
          type: String,
          required: true,
          unique: true,
          uppercase: true
          // Example: "STRAIGHT", "CURVED"
        },
        description: {
          type: String,
          trim: true
        },
        image: {
          type: String
        },
        isTuckable: {
          type: Boolean,
          default: true
        },
        additionalPrice: {
          type: Number,
          default: 0,
          min: 0
        },
        isActive: {
          type: Boolean,
          default: true
        }
      }
    ],

    // MONOGRAM OPTIONS
    monogramOptions: {
      enabled: {
        type: Boolean,
        default: true
      },
      basePrice: {
        type: Number,
        default: 15,
        min: 0
      },
      positions: [
        {
          name: String,
          code: String,
          additionalPrice: { type: Number, default: 0 }
          // Example: "Cuff", "Chest", "Collar"
        }
      ],
      fonts: [
        {
          name: String,
          code: String,
          preview: String,
          additionalPrice: { type: Number, default: 0 }
        }
      ],
      threadColors: [
        {
          name: String,
          hexCode: String,
          additionalPrice: { type: Number, default: 0 }
        }
      ],
      maxCharacters: {
        type: Number,
        default: 3
      }
    },

    // CONTRAST OPTIONS (different fabric for collar/cuffs)
    contrastOptions: {
      enabled: {
        type: Boolean,
        default: true
      },
      collarContrastPrice: {
        type: Number,
        default: 20,
        min: 0
      },
      cuffContrastPrice: {
        type: Number,
        default: 15,
        min: 0
      },
      availableContrasts: [
        {
          name: String,
          fabricType: String,
          color: String,
          image: String
        }
      ]
    },

    // BUTTON OPTIONS
    buttons: [
      {
        name: {
          type: String,
          required: true,
          trim: true
        },
        code: {
          type: String,
          required: true,
          unique: true,
          uppercase: true
        },
        material: {
          type: String,
          enum: ["Plastic", "Mother of Pearl", "Horn", "Wood", "Metal"]
        },
        color: String,
        image: String,
        additionalPrice: {
          type: Number,
          default: 0,
          min: 0
        },
        isActive: {
          type: Boolean,
          default: true
        }
      }
    ],

    // Version tracking
    version: {
      type: String,
      default: "1.0"
    },

    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  {
    timestamps: true
  }
);

// STATIC METHOD - Get active options only
customizationOptionsSchema.statics.getActiveOptions = async function () {
  const options = await this.findOne();
  
  if (!options) return null;

  return {
    collars: options.collars.filter(c => c.isActive),
    cuffs: options.cuffs.filter(c => c.isActive),
    sleeves: options.sleeves.filter(s => s.isActive),
    fits: options.fits.filter(f => f.isActive),
    pockets: options.pockets.filter(p => p.isActive),
    plackets: options.plackets.filter(p => p.isActive),
    backStyles: options.backStyles.filter(b => b.isActive),
    bottomStyles: options.bottomStyles.filter(b => b.isActive),
    buttons: options.buttons.filter(b => b.isActive),
    monogramOptions: options.monogramOptions,
    contrastOptions: options.contrastOptions
  };
};

// STATIC METHOD - Calculate customization price
customizationOptionsSchema.statics.calculatePrice = function (selections) {
  let total = 0;
  
  // Add prices based on selections
  if (selections.collar) total += selections.collar.additionalPrice || 0;
  if (selections.cuff) total += selections.cuff.additionalPrice || 0;
  if (selections.sleeve) total += selections.sleeve.additionalPrice || 0;
  if (selections.fit) total += selections.fit.additionalPrice || 0;
  if (selections.pocket) total += selections.pocket.additionalPrice || 0;
  if (selections.placket) total += selections.placket.additionalPrice || 0;
  if (selections.backStyle) total += selections.backStyle.additionalPrice || 0;
  if (selections.bottomStyle) total += selections.bottomStyle.additionalPrice || 0;
  if (selections.button) total += selections.button.additionalPrice || 0;
  
  if (selections.monogram?.enabled) {
    total += selections.monogram.basePrice || 0;
  }
  
  if (selections.contrast?.collar) {
    total += selections.contrast.collarPrice || 0;
  }
  
  if (selections.contrast?.cuffs) {
    total += selections.contrast.cuffPrice || 0;
  }
  
  return total;
};

export default mongoose.model("CustomizationOptions", customizationOptionsSchema);