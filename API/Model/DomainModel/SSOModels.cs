using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace Model.DomainModel
{
    public class SSOCallbackRequestModel
    {
        public string Token { get; set; }
        public string Username { get; set; }
    }

    // ADTW verify-token response
    public class ADTWVerifyResponseModel
    {
        [JsonPropertyName("success")]
        public bool Success { get; set; }

        [JsonPropertyName("valid")]
        public bool Valid { get; set; }

        [JsonPropertyName("data")]
        public ADTWUserData Data { get; set; }
    }

    public class ADTWUserData
    {
        [JsonPropertyName("id")]
        public int Id { get; set; }

        [JsonPropertyName("name")]
        public string Name { get; set; }

        [JsonPropertyName("email")]
        public string Email { get; set; }

        [JsonPropertyName("username")]
        public string Username { get; set; }

        [JsonPropertyName("phone_number")]
        public string PhoneNumber { get; set; }

        [JsonPropertyName("is_superadmin")]
        public bool IsSuperadmin { get; set; }

        [JsonPropertyName("portals")]
        public List<ADTWPortal> Portals { get; set; }

        [JsonPropertyName("expires_at")]
        public DateTime ExpiresAt { get; set; }
    }

    public class ADTWPortal
    {
        [JsonPropertyName("portal_id")]
        public int PortalId { get; set; }

        [JsonPropertyName("portal_name")]
        public string PortalName { get; set; }   // "TELP" check pannurom

        [JsonPropertyName("role_type")]
        public string RoleType { get; set; }
    }
}



