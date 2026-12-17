using AutoMapper;
using BAL.Interface;
//using DocumentFormat.OpenXml.EMMA;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Model.Constants;
using Model.DomainModel;
using Model.ViewModel;
using Serilog;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using TIMEAPI.Controllers;
using TIMEAPI.Infrastructure;
using TIMEAPI.Infrastructure;
using Utils.Interface;

namespace API.Controllers
{
    public class AuthController : BaseController
    {
        private readonly ILogger<AuthController> _logger;
        private readonly IAccountBAL _accountBAL;
        private readonly ISettingBAL _settingsBAL;
        private readonly IJwtAuthManager _jwtAuthManager;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _config;
        private readonly IMapper _mapper;

        public AuthController(
            ILogger<AuthController> logger,
            IAccountBAL accountBAL,
            ISettingBAL settingsBAL,
            IJwtAuthManager jwtAuthManager,
            IHttpClientFactory httpClientFactory,
            IConfiguration config,
            IMapper mapper)
        {
            _logger = logger;
            _accountBAL = accountBAL;
            _settingsBAL = settingsBAL;
            _jwtAuthManager = jwtAuthManager;
            _httpClientFactory = httpClientFactory;
            _config = config;
            _mapper = mapper;
        }

        // ─────────────────────────────────────────────────────
        // URL:
        // Angular calls this with token after ADTW SSO login
        // POST /api/auth/callback
        // Body: { "token": "ADTW_TOKEN_HERE" }
        // ─────────────────────────────────────────────────────
        [AllowAnonymous]
        [HttpPost("Callback")]
        public async Task<ResponseViewModel> Callback([FromBody] SSOCallbackRequestModel request)
        {
            try
            {
                // STEP 1: Call ADTW verify-token
                var client = _httpClientFactory.CreateClient();

                var payload = JsonSerializer.Serialize(new { token = request.Token });
                var content = new StringContent(payload, Encoding.UTF8, "application/json");

                var adtwResponse = await client.PostAsync(
                    "https://adtwsso.klabsindia.com/api/auth/verify-token", content);

                var adtwBody = await adtwResponse.Content.ReadAsStringAsync();

                if (!adtwResponse.IsSuccessStatusCode)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Failed,
                        Data = null,
                        Message = "SSO verification failed"
                    };
                }

                var adtwResult = JsonSerializer.Deserialize<ADTWVerifyResponseModel>(adtwBody,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

                // STEP 2: Check valid:true
                if (adtwResult == null || !adtwResult.Valid)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Failed,
                        Data = null,
                        Message = "Invalid or expired SSO token"
                    };
                }

                // STEP 3: Check Patrol 360 in portals[]
                bool hasTelpAccess = adtwResult.Data?.Portals?
                    .Any(p => p.PortalName == "Patrol 360") ?? false;

                if (!hasTelpAccess)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Failed,
                        Data = null,
                        Message = "User does not have Patrol 360 portal access"
                    };
                }

                // STEP 4: Find user in TIME DB
                string email = adtwResult.Data?.Email ?? request.Username;

                AccountUserModel? user = _accountBAL.GetUser(
                    IsActive: true,
                    Email: email
                );

                AccountUserViewModel userViewData = _mapper.Map<AccountUserViewModel>(user);

                if(user == null)
                {

                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Failed,
                        Data = null,
                        Message = "User does not Exists"
                    };
                }
                userViewData.LoginId = user.UserId;

                // STEP 5: Generate YOUR JWT — same as AccountController Login
                var claims = new[]
                {
            new Claim(ClaimTypes.Email,               user.Email),
            new Claim(Constants.UserId,               user.UserId),
            new Claim(Constants.LoginId,              userViewData.LoginId),
            new Claim(Constants.Name,                 user.FirstName + " " + user.LastName),
            new Claim(Constants.RoleId,               user.RoleId),
            new Claim(Constants.RoleCode, user.RoleCode),
            new Claim(Constants.Mobile,               user.Mobile),
            new Claim(Constants.RoleCode,             user.RoleCode),
            new Claim(JwtRegisteredClaimNames.NameId, user.UserNumber),
        };

                JwtAuthResult tokenResult = _jwtAuthManager.GenerateTokens(
                    user.Email, claims, DateTime.Now);

                // STEP 6: Get privileges
                List<string> privileges;

                if (user.RoleCode == "ADM")
                {
                    privileges = _settingsBAL.Account_Role_Privilege_Get_All(user.RoleId)?.Select(x => x.PrivilegeCode)?.ToList() ?? new List<string>();
                }
                else
                {
                    privileges = _settingsBAL.Account_Role_Privilege_Login_Get(user.RoleId)?.Select(x => x.PrivilegeCode)?.ToList() ?? new List<string>();
                }

                string FirstName = user.FirstName;
                string LastName = user.LastName;
                string RoleName = user.RoleName;
                string Mobile = user.Mobile;

                // STEP 7: Return — same structure as Login
                var loginData = new
                {
                    loginId = user.UserId,
                    userId = user.UserId,
                    userName = user.Email,
                    password = "",
                    email = user.Email,

                    accessToken = "Bearer " + tokenResult.AccessToken,
                    refreshToken = tokenResult.RefreshToken.TokenString,

                    isActive = true,
                    lastLoginDate = DateTime.MinValue,

                    userNumber = user.UserNumber,
                    firstName = user.FirstName,
                    lastName = user.LastName,
                    role = user.RoleName,

                    privillage = privileges,

                    userDetails = new
                    {
                        userId = user.UserId,
                        userNumber = user.UserNumber,

                        firstName = user.FirstName,
                        lastName = user.LastName,

                        email = user.Email,
                        mobile = user.Mobile,
                        dob = user.DOB,

                        isActive = true,
                        isContractor = user.IsContractor,

                        roleId = user.RoleId,
                        roleCode = user.RoleCode,
                        roleName = user.RoleName,

                        password = "",
                        pofileImageId = user.PofileImageId,

                        prefix = user.Prefix,
                        suffix = user.Suffix,
                        runningNumber = user.RunningNumber,

                        districtId = "",
                        divisionId = "",
                        departmentId = "",

                        district = "",
                        division = "",
                        department = "",

                        userGroup = user.UserGroup,
                        userGroupName = user.UserGroupName,
                        userGroupCode = user.UserGroupCode,

                        districtIdList = new List<string>(),
                        divisionIdList = new List<string>(),
                        departmentIdList = new List<string>(),
                        departmentNameList = new List<string>(),

                        createdBy = user.CreatedBy,
                        createdByUserName = user.CreatedBy,
                        createdDate = user.CreatedDate,

                        modifiedBy = user.ModifiedBy,
                        modifiedByUserName = user.ModifiedByUserName,
                        modifiedDate = user.ModifiedDate,

                        deletedBy = user.DeletedBy,
                        deletedByUserName = user.DeletedByUserName,
                        deletedDate = user.DeletedDate,

                        savedBy = "",
                        savedByUserName = "",
                        savedDate = DateTime.MinValue
                    }
                };

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Success,
                    Data = loginData,
                    Message = "SSO Login successful"
                };
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Error,
                    Data = null,
                    Message = ex.Message
                };
            }
        }
    }

}