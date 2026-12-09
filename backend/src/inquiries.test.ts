import assert from "node:assert/strict";
import test from "node:test";
import { rolePermissions } from "./security.js";
import { inquirySchema, inquiryStatusSchema } from "./validation.js";

test("inquirySchema validates contact and grievance payloads and rejects invalid entries", () => {
  const grievance = inquirySchema.parse({
    source: "grievance",
    name: "रमेश शर्मा",
    email: "ramesh@example.com",
    phone: "9806239561",
    subject: "शिकायत (Grievance)",
    reference_url: "https://www.news24x7india.com/news/test-article",
    message: "इस खबर में तथ्य सुधार की आवश्यकता है।",
  });
  assert.equal(grievance.source, "grievance");
  assert.equal(grievance.email, "ramesh@example.com");

  const contact = inquirySchema.parse({
    name: "अमित वर्मा",
    email: "amit@example.com",
    subject: "सामान्य पूछताछ",
    message: "समाचार भेजने हेतु संपर्क करना है।",
  });
  assert.equal(contact.source, "contact");
  assert.equal(contact.phone, "");

  assert.throws(() =>
    inquirySchema.parse({ name: "A", email: "bad-email", subject: "x", message: "ok" }),
  );
  assert.throws(() =>
    inquiryStatusSchema.parse({ status: "deleted" }),
  );
  assert.equal(inquiryStatusSchema.parse({ status: "resolved", admin_note: "Done" }).status, "resolved");
});

test("only super_admin and admin have inquiries permission", () => {
  const canAccessInquiries = (role: keyof typeof rolePermissions) =>
    rolePermissions[role].has("*") || rolePermissions[role].has("inquiries");

  assert.equal(canAccessInquiries("super_admin"), true);
  assert.equal(canAccessInquiries("admin"), true);
  assert.equal(canAccessInquiries("editor"), false);
  assert.equal(canAccessInquiries("reporter"), false);
  assert.equal(canAccessInquiries("ad_manager"), false);
});
