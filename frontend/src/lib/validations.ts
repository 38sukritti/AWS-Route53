import { z } from "zod";
import { ROUTING_POLICIES, SUPPORTED_RECORD_TYPES } from "@/types/dns-record";

const DOMAIN_LABEL_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;
const RECORD_LABEL_REGEX = /^(?:\*|[a-zA-Z0-9_](?:[a-zA-Z0-9_-]{0,61}[a-zA-Z0-9_])?)$/;
const IPV4_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
const VPC_ID_REGEX = /^vpc-[0-9a-fA-F]{8,17}$/;

export function isValidDomainName(raw: string): boolean {
  const cleaned = raw.trim().replace(/\.+$/, "").toLowerCase();
  if (!cleaned || cleaned.length > 253) return false;
  const labels = cleaned.split(".");
  if (labels.length < 2) return false;
  if (!labels.every((label) => DOMAIN_LABEL_REGEX.test(label))) return false;
  const tld = labels[labels.length - 1];
  return tld.length >= 2 && !/^\d+$/.test(tld);
}

export function isValidHostname(raw: string, allowDot = false): boolean {
  const trimmed = raw.trim();
  if (allowDot && trimmed === ".") return true;
  const cleaned = trimmed.replace(/\.+$/, "").toLowerCase();
  if (!cleaned || cleaned.length > 253) return false;
  const labels = cleaned.split(".");
  if (labels.length < 2) return false;
  return labels.every((label, index) => {
    if (index === 0 && label.startsWith("_")) {
      return RECORD_LABEL_REGEX.test(label);
    }
    return DOMAIN_LABEL_REGEX.test(label);
  });
}

export function isValidIPv4(raw: string): boolean {
  return IPV4_REGEX.test(raw.trim());
}

export function isValidIPv6(raw: string): boolean {
  const val = raw.trim();
  if (!val || val.includes(" ")) return false;
  if (!val.includes(":")) return false;
  // Use URL IPv6 host parser for strict RFC compliance in browser/Node environments
  try {
    const parsed = new URL(`http://[${val}]`);
    return parsed.hostname === `[${val.toLowerCase()}]` || parsed.hostname.startsWith("[");
  } catch {
    return false;
  }
}

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Email or username is required")
    .max(255, "Identifier must be under 255 characters"),
  password: z
    .string()
    .min(1, "Password is required")
    .max(255, "Password must be under 255 characters"),
  user_type: z.enum(["root", "iam"]).default("root"),
  remember_me: z.boolean().default(false),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(64, "Username must be at most 64 characters")
      .regex(/^[a-zA-Z0-9._-]+$/, "Only letters, numbers, dots, underscores, and hyphens allowed"),
    email: z
      .string()
      .trim()
      .min(1, "Email address is required")
      .email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(255, "Password must be under 255 characters"),
    confirm_password: z.string().min(1, "Confirm your password"),
    user_type: z.enum(["root", "iam"]).default("root"),
    remember_me: z.boolean().default(true),
  })
  .refine((data) => data.password === data.confirm_password, {
    path: ["confirm_password"],
    message: "Passwords do not match",
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const hostedZoneFormSchema = z
  .object({
    domain_name: z
      .string()
      .trim()
      .min(1, "Domain name is required")
      .max(253, "Domain name must be at most 253 characters")
      .refine(isValidDomainName, "Enter a valid domain name (e.g., example.com)"),
    description: z.string().max(500, "Description must be at most 500 characters").default(""),
    zone_type: z.enum(["PUBLIC", "PRIVATE"]),
    vpc_id: z.string().optional().default(""),
    vpc_region: z.string().optional().default("us-east-1"),
  })
  .superRefine((data, ctx) => {
    if (data.zone_type === "PRIVATE" && data.vpc_id && data.vpc_id.trim() !== "") {
      if (!VPC_ID_REGEX.test(data.vpc_id.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["vpc_id"],
          message: "VPC ID must match AWS format (e.g., vpc-0a1b2c3d4e5f67890)",
        });
      }
    }
  });

export type HostedZoneFormValues = z.infer<typeof hostedZoneFormSchema>;

export const hostedZoneEditSchema = z
  .object({
    description: z.string().max(500, "Description must be at most 500 characters").default(""),
    zone_type: z.enum(["PUBLIC", "PRIVATE"]),
    vpc_id: z.string().optional().default(""),
    vpc_region: z.string().optional().default("us-east-1"),
  })
  .superRefine((data, ctx) => {
    if (data.zone_type === "PRIVATE" && data.vpc_id && data.vpc_id.trim() !== "") {
      if (!VPC_ID_REGEX.test(data.vpc_id.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["vpc_id"],
          message: "VPC ID must match AWS format (e.g., vpc-0a1b2c3d4e5f67890)",
        });
      }
    }
  });

export type HostedZoneEditFormValues = z.infer<typeof hostedZoneEditSchema>;

export const dnsRecordFormSchema = z
  .object({
    record_name: z.string().max(253, "Record name must be at most 253 characters").default(""),
    record_type: z.enum(SUPPORTED_RECORD_TYPES),
    ttl: z.coerce
      .number({ invalid_type_error: "TTL must be a number" })
      .int("TTL must be a whole number")
      .min(0, "TTL must be 0 or greater")
      .max(2147483647, "TTL exceeds maximum DNS limit"),
    routing_policy: z.enum(ROUTING_POLICIES).default("Simple"),
    differentiator: z.string().max(128, "Differentiator must be 128 characters or fewer").default(""),
    is_alias: z.boolean().default(false),
    alias_target: z.string().max(255, "Alias target must be 255 characters or fewer").default(""),
    health_check_id: z.string().max(128, "Health check ID must be 128 characters or fewer").default(""),
    evaluate_target_health: z.boolean().default(false),
    is_protected: z.boolean().default(false),
    simple_values: z.array(z.object({ value: z.string() })).default([{ value: "" }]),
    mx_values: z
      .array(
        z.object({
          priority: z.coerce.number().int().min(0).max(65535),
          host: z.string(),
        })
      )
      .default([{ priority: 10, host: "" }]),
    srv_values: z
      .array(
        z.object({
          priority: z.coerce.number().int().min(0).max(65535),
          weight: z.coerce.number().int().min(0).max(65535),
          port: z.coerce.number().int().min(1).max(65535),
          target: z.string(),
        })
      )
      .default([{ priority: 10, weight: 5, port: 443, target: "" }]),
    caa_values: z
      .array(
        z.object({
          flags: z.coerce.number().int().min(0).max(255),
          tag: z.enum(["issue", "issuewild", "iodef"]),
          value: z.string(),
        })
      )
      .default([{ flags: 0, tag: "issue", value: "" }]),
    soa_values: z
      .object({
        mname: z.string().default("ns-101.awsdns-mock.net."),
        rname: z.string().default("hostmaster.awsdns-mock.com."),
        serial: z.coerce.number().int().min(0).default(1),
        refresh: z.coerce.number().int().min(0).default(7200),
        retry: z.coerce.number().int().min(0).default(900),
        expire: z.coerce.number().int().min(0).default(1209600),
        minimum: z.coerce.number().int().min(0).default(86400),
      })
      .default({
        mname: "ns-101.awsdns-mock.net.",
        rname: "hostmaster.awsdns-mock.com.",
        serial: 1,
        refresh: 7200,
        retry: 900,
        expire: 1209600,
        minimum: 86400,
      }),
  })
  .superRefine((data, ctx) => {
    const type = data.record_type;

    if (data.record_name.trim() !== "" && data.record_name.trim() !== "@") {
      const labels = data.record_name.trim().replace(/\.+$/, "").split(".");
      for (let i = 0; i < labels.length; i++) {
        if (labels[i] === "*" && i !== 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["record_name"],
            message: "Wildcard '*' is only allowed as the leftmost label",
          });
          break;
        }
        if (!RECORD_LABEL_REGEX.test(labels[i])) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["record_name"],
            message: `Invalid record label '${labels[i]}'`,
          });
          break;
        }
      }
    }

    if (data.is_alias) {
      if (!data.alias_target.trim() || !isValidHostname(data.alias_target.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["alias_target"],
          message: "Enter a valid AWS or DNS alias target (e.g., d111111abcdef8.cloudfront.net)",
        });
      }
      return;
    }

    if (type === "SOA") {
      if (!isValidHostname(data.soa_values.mname.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["soa_values", "mname"],
          message: "Enter a valid primary name server hostname",
        });
      }
      if (!isValidHostname(data.soa_values.rname.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["soa_values", "rname"],
          message: "Enter a valid responsible person domain (e.g., hostmaster.example.com)",
        });
      }
      return;
    }

    if (type === "A" || type === "AAAA" || type === "CNAME" || type === "TXT" || type === "NS" || type === "PTR") {
      if (data.simple_values.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["simple_values"],
          message: "At least one value is required",
        });
        return;
      }
      if (type === "CNAME" && data.simple_values.length > 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["simple_values"],
          message: "CNAME records can only have one target value",
        });
      }
      data.simple_values.forEach((entry, idx) => {
        const val = entry.value.trim();
        if (!val) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["simple_values", idx, "value"],
            message: "Value is required",
          });
          return;
        }
        if (type === "A" && !isValidIPv4(val)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["simple_values", idx, "value"],
            message: "Enter a valid IPv4 address (e.g., 192.0.2.1)",
          });
        } else if (type === "AAAA" && !isValidIPv6(val)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["simple_values", idx, "value"],
            message: "Enter a valid IPv6 address (e.g., 2001:db8::1)",
          });
        } else if ((type === "CNAME" || type === "NS" || type === "PTR") && !isValidHostname(val)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["simple_values", idx, "value"],
            message: "Enter a valid domain/hostname (e.g., target.example.com)",
          });
        }
      });
    } else if (type === "MX") {
      if (data.mx_values.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["mx_values"],
          message: "At least one MX target is required",
        });
      }
      data.mx_values.forEach((entry, idx) => {
        if (!isValidHostname(entry.host)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["mx_values", idx, "host"],
            message: "Enter a valid mail server hostname (e.g., mail.example.com)",
          });
        }
      });
    } else if (type === "SRV") {
      if (data.srv_values.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["srv_values"],
          message: "At least one SRV target is required",
        });
      }
      data.srv_values.forEach((entry, idx) => {
        if (!isValidHostname(entry.target, true)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["srv_values", idx, "target"],
            message: "Enter a valid target hostname or '.'",
          });
        }
      });
    } else if (type === "CAA") {
      if (data.caa_values.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["caa_values"],
          message: "At least one CAA entry is required",
        });
      }
      data.caa_values.forEach((entry, idx) => {
        if (!entry.value.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["caa_values", idx, "value"],
            message: "CAA issuer/value is required (e.g., letsencrypt.org)",
          });
        }
      });
    }
  });

export type DnsRecordFormValues = z.infer<typeof dnsRecordFormSchema>;
