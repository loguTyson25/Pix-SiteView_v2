
using AutoMapper;
using BAL.Interface;
using DAL;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Model.Constants;
using Model.DomainModel;
using Model.ViewModel;
using Newtonsoft.Json;
using Serilog;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using Utils.Interface;

namespace TIMEAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class DashboardController : BaseController
    {
        private readonly ILogger<AccountController> _logger;
        private readonly ISettingBAL _settingBAL;
        private readonly IWorkBAL _workBAL;
        private readonly IMapper _mapper;
        private readonly IFTPHelpers _ftpHelper;
        private readonly IConfiguration _configuration;

        private readonly IGeneralBAL _generalBAL;
        private readonly string _baseUrl;
       // private readonly IAmazonS3 _s3;

        public DashboardController(ILogger<AccountController> logger, ISettingBAL settingBAL, IMapper mapper, 
            IWorkBAL workBAL, IFTPHelpers ftpHelper, IGeneralBAL generalBAL, IConfiguration configuration
           )
        {
            _logger = logger;
            _settingBAL = settingBAL;
            _configuration = configuration;
            _mapper = mapper;
            _workBAL = workBAL;

            _ftpHelper = ftpHelper;
            _generalBAL = generalBAL;
           // _s3 = s3;
            _baseUrl = configuration["CameraSettings:InstanceUrl"];
        }
        // Modified by indu for dashboard record counts
        #region Dashboard
        [HttpPost("[action]")]
        public ResponseViewModel Dashboard_RecordCount_Get(DashboardFilterModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
                string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(DepartmentIds))
                {
                    model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }

                DashboardRecordCountCardModel responce = _workBAL.DashboardGetCountData(model, roleCode, UserGroupName, userId, roleId);



                if (responce != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = responce,
                    };
                }

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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

        [HttpPost("[action]")]
        public ResponseViewModel Dashboard_Tender_Chart(DashboardFilterModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(DepartmentIds))
                {
                    model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }

                TenderChartModel responce = _workBAL.DashboardGet_TenderChart(model, roleCode, userId, roleId);

                if (responce != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = responce,
                    };
                }

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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

        [HttpPost("[action]")]
        public ResponseViewModel Dashboard_Mbook_Chart(DashboardFilterModel model, string RoleCode, string UserId, string RoleId)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(DepartmentIds))
                {
                    model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }

                TenderChartModel responce = _workBAL.DashboardGet_MbookChart(model, roleCode, userId, roleId);

                if (responce != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = responce,
                    };
                }

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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
        #endregion Dashboard

        #region Alert
        [HttpPost("[action]")]
        public ResponseViewModel Alert_Get(AlertFilterModel model)
        {
            try
            {
                string UserId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: UserId)?.FirstOrDefault() ?? new AccountUserModel();
                if (model.DivisionIds == null || model.DivisionIds?.Count == 0)
                {
                    model.DivisionIds = currentUser.DivisionIdList?.ToList() ?? new List<string>();
                }
                model.RoleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";

                int TotalCount = 0;
                List<AlertMasterModel> list = _workBAL.Alert_Get(model, out TotalCount);

                if (list != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = list,
                        TotalRecordCount = TotalCount
                    };
                }
                else
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Failed,
                        Data = null,
                        Message = "Somthing went wrong"
                    };
                }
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
        [HttpPost("[action]")]
        public ResponseViewModel Alert_Resolve(ResolveAlertModel model)
        {
            try
            {
                if (!string.IsNullOrWhiteSpace(model.Id) && !string.IsNullOrWhiteSpace(model.UpdatedNote))
                {
                    model.SavedBy = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                    model.SavedByUserName = User.Claims.Where(x => x.Type == Constants.Name)?.FirstOrDefault()?.Value ?? "";
                    model.SavedDate = DateTime.Now;
                    bool result = _generalBAL.Alert_Resolve(model.Id, model.SavedBy, model.SavedByUserName, model.UpdatedNote);

                    if (result)
                    {
                        return new ResponseViewModel()
                        {
                            Status = ResponseConstants.Success,
                            Data = result,
                            Message = "Saved Successfully",
                        };
                    }
                }

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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

        #endregion Alert



        #region dashboardcounts

        [HttpPost("[action]")]
        public ResponseViewModel Dashboard_Division_Count_Get(DashboardFilterModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
                string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    List<string> UserDivision = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }


                List<string> selectedDivision = model.DivisionIds;


                if (!string.IsNullOrWhiteSpace(DepartmentIds))
                {
                    model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }

                model.DivisionIds = model.DivisionIds.Where(x => (selectedDivision != null && selectedDivision.Contains(x)) || selectedDivision == null || selectedDivision.Count() == 0).ToList();

                List<DashboardDivisionCountModel> responce = _workBAL.Dashboard_Dvision_Count(model, roleCode, userId, roleId);

                if (responce != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = responce,
                    };
                }

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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

        [HttpPost("[action]")]
        public ResponseViewModel Dashboard_Division_district_Count_Get(DashboardFilterModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
                string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    List<string> UserDivision = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }


                List<string> selectedDivision = model.DivisionIds;
                List<string> selectedDistrict = model.DistrictIds;


                if (!string.IsNullOrWhiteSpace(DepartmentIds))
                {
                    model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }

                model.DivisionIds = model.DivisionIds.Where(x => (selectedDivision != null && selectedDivision.Contains(x)) || selectedDivision == null || selectedDivision.Count() == 0).ToList();

                if (model.DistrictIds != null)
                {
                    model.DistrictIds = model.DistrictIds.Where(x => (selectedDistrict != null && selectedDistrict.Contains(x)) || selectedDistrict == null || selectedDistrict.Count() == 0).ToList();
                }

                List<DashboardDivisionCountModel> responce = _workBAL.Dashboard_Division_district_Count(model, roleCode, userId, roleId);

                if (responce != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = responce,
                    };
                }

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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




        [HttpPost("[action]")]
        public ResponseViewModel Dashboard_Scheme_Count_Get(DashboardFilterModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
                string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    List<string> UserDivision = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }


                List<string> selectedDivision = model.DivisionIds;


                if (!string.IsNullOrWhiteSpace(DepartmentIds))
                {
                    model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }

                model.DivisionIds = model.DivisionIds.Where(x => (selectedDivision != null && selectedDivision.Contains(x)) || selectedDivision == null || selectedDivision.Count() == 0).ToList();

                List<DashboardDivisionCountModel> responce = _workBAL.Dashboard_Scheme_Count(model, roleCode, userId, roleId);

                if (responce != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = responce,
                    };
                }

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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





        [HttpPost("[action]")]
        public ResponseViewModel Dashboard_Mbook_Count_Get(DashboardFilterModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
                string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    List<string> UserDivision = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }


                List<string> selectedDivision = model.DivisionIds;
                List<string> selectedDistrict = model.DistrictIds;


                if (!string.IsNullOrWhiteSpace(DepartmentIds))
                {
                    model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }

                model.DivisionIds = model.DivisionIds.Where(x => (selectedDivision != null && selectedDivision.Contains(x)) || selectedDivision == null || selectedDivision.Count() == 0).ToList();

                if (model.DistrictIds != null)
                {
                    model.DistrictIds = model.DistrictIds.Where(x => (selectedDistrict != null && selectedDistrict.Contains(x)) || selectedDistrict == null || selectedDistrict.Count() == 0).ToList();
                }

                List<DashboardDivisionCountModel> responce = _workBAL.Dashboard_mbook_Count(model, roleCode, userId, roleId);

                if (responce != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = responce,
                    };
                }

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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



        [HttpPost("[action]")]
        public ResponseViewModel GetDivision_Mbook_Count(DashboardFilterModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
                string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    List<string> UserDivision = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }


                List<string> selectedDivision = model.DivisionIds;
                List<string> selectedDistrict = model.DistrictIds;


                if (!string.IsNullOrWhiteSpace(DepartmentIds))
                {
                    model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }

                model.DivisionIds = model.DivisionIds.Where(x => (selectedDivision != null && selectedDivision.Contains(x)) || selectedDivision == null || selectedDivision.Count() == 0).ToList();

                if (model.DistrictIds != null)
                {
                    model.DistrictIds = model.DistrictIds.Where(x => (selectedDistrict != null && selectedDistrict.Contains(x)) || selectedDistrict == null || selectedDistrict.Count() == 0).ToList();
                }

                List<DashboardDivisionCountModel> responce = _workBAL.GetDivision_Mbook_Count(model, roleCode, userId, roleId);

                if (responce != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = responce,
                    };
                }

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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




        #endregion dashboardcounts


        #region cameralive



        //   [HttpPost("DashboardcameraLive")]

        //   public async Task<ResponseViewModel> DashboardcameraLive(DashboardCameraFilterModel model)
        //   {
        //       try
        //       {
        //           string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
        //           string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
        //           string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
        //           string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

        //           AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

        //           string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
        //           if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
        //           {
        //               List<string> UserDivision = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
        //           }


        //           List<string> selectedDivision = model.DivisionIds;

        //           List<string> selectedDistrict = model.DistrictIds;


        //           if (!string.IsNullOrWhiteSpace(DepartmentIds))
        //           {
        //               model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
        //           }
        //           if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
        //           {
        //               model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
        //           }
        //           if (!string.IsNullOrWhiteSpace(currentUser.DistrictId))
        //           {
        //               model.DistrictIds = currentUser.DistrictId.Split(",").Select(x => x.Trim()).ToList();
        //           }
        //           int TotalCount = 0;



        //           if (model.DivisionIds != null && selectedDivision != null && selectedDivision.Any())
        //           {
        //               model.DivisionIds =
        //                   model.DivisionIds
        //                   .Where(d => selectedDivision.Contains(d))
        //                   .ToList();
        //           }


        //           if (model.DistrictIds != null && selectedDistrict != null && selectedDistrict.Any())
        //           {
        //               model.DistrictIds =
        //                   model.DistrictIds
        //                   .Where(d => selectedDistrict.Contains(d))
        //                   .ToList();
        //           }
        //           if (string.IsNullOrWhiteSpace(model.ContractorCompanyName) && currentUser.FirstName.Contains("AV"))
        //           {
        //               model.ContractorCompanyName = "pixous_technologies_private_limited";
        //           }


        //           int totalCount = 0;
        //           List<DashboardCameraModel> response = new();





        //           var statusTypes = (model.StatusTypes ?? new List<string>())
        //               .Select(x => x.ToUpper())
        //               .ToList();

        //           bool hasLive = statusTypes.Contains("LIVE");
        //           bool hasCompleted = statusTypes.Contains("COMPLETED");
        //           bool hasAlert = statusTypes.Contains("ALERT");


        //           if (hasLive && hasCompleted && hasAlert)
        //               model.IsActive = null;
        //           else if (hasAlert && hasCompleted)
        //               model.IsActive = null;
        //           if (hasLive && hasCompleted)
        //               model.IsActive = null;
        //           else if (hasLive && !hasCompleted && !hasAlert)
        //               model.IsActive = true;
        //           else if (hasCompleted && !hasLive && !hasAlert)
        //               model.IsActive = false;

        //           if (model.type == "Report")
        //           {
        //               response = _workBAL.Dashboard_CameraReport(model, out totalCount);


        //               int skip=model.Skip;
        //               int take=model.Take;
        //               model.Skip = 0;
        //               model.Take = int.MaxValue;



        //               (response, totalCount) = _workBAL.Dashboard_LiveStreaming(model);
        //               response = response;
        //               totalCount = totalCount;


        //               var rtspStatus = await _workBAL.GetRtspStatusFromMediaMTX();

        //               int rtspTotalCount = rtspStatus?.Count ?? 0;



        //               foreach (var cam in response)
        //               {
        //                   if (string.IsNullOrWhiteSpace(cam.LiveUrl) ||
        //                       !Uri.TryCreate(cam.LiveUrl, UriKind.Absolute, out var uri))
        //                   {
        //                       cam.IsRtspValid = false;
        //                       //cam.IsRtspLive = false;
        //                       continue;
        //                   }

        //                   var path = uri.AbsolutePath.Trim('/');

        //                   if (!rtspStatus.TryGetValue(path, out var isReady))
        //                   {
        //                       cam.IsRtspValid = false;
        //                       //cam.IsRtspLive = false;
        //                   }
        //                   else
        //                   {
        //                       cam.IsRtspValid = true;
        //                       cam.IsRtspValid = isReady;
        //                   }
        //               }

        //               if (hasAlert && !hasCompleted && !hasLive)
        //               {


        //                    response = response
        //.Where(c => !c.IsRtspValid && c.IsActive == true)
        //.ToList();



        //                   totalCount = response.Count();

        //               }

        //               if (hasAlert && hasCompleted && !hasLive)
        //               {
        //                   response = response
        //                     .Where(c => !c.IsRtspValid || c.IsActive != true)
        //                     .ToList();
        //                   totalCount = response.Count();
        //                   //response = response
        //                   //   .Skip(skip)
        //                   //   .Take(take)
        //                   //   .ToList();

        //               }

        //               if (hasLive && !hasAlert && !hasCompleted)
        //               {

        //                   response = response
        //                       .Where(c => c.IsActive == true && c.IsRtspValid == true)
        //                       .ToList();
        //                   totalCount = response.Count();

        //               }
        //               else if (hasLive && hasCompleted && !hasAlert)
        //               {

        //                   response = response
        //                       .Where(c => c.IsRtspValid == true || c.IsActive == false)
        //                       .ToList();
        //                   totalCount = response.Count();

        //               }
        //               foreach (var cam in response)
        //               {
        //                   string cameraId = GetCameraIdFromRtmp(cam.RtmpUrl);
        //                   if (string.IsNullOrWhiteSpace(cameraId))
        //                       continue;

        //                   try
        //                   {
        //                       cam.LatestSnapshot = await GetLatestSnapshot(cameraId);
        //                   }
        //                   catch
        //                   {
        //                       cam.LatestSnapshot = null;
        //                   }

        //                   try
        //                   {
        //                       cam.LatestVideoRecord = GetLatestVideoUrl(cameraId);
        //                   }
        //                   catch
        //                   {
        //                       cam.LatestVideoRecord = null;
        //                   }
        //               }


        //               response = response
        //                      .Skip(skip)
        //                      .Take(take)
        //                      .ToList();


        //               return new ResponseViewModel
        //               {
        //                   Status = ResponseConstants.Success,
        //                   Data = response,
        //                   TotalRecordCount = totalCount
        //               };
        //           }




        //           else if (model.type == "Alert")
        //           {
        //               int skip=model.Skip;
        //               int take=model.Take;
        //               model.Skip = 0;
        //               model.Take = int.MaxValue;



        //               (response, totalCount) = _workBAL.Dashboard_LiveStreaming(model);
        //               response = response;
        //               totalCount = totalCount;


        //               var rtspStatus = await _workBAL.GetRtspStatusFromMediaMTX();

        //               int rtspTotalCount = rtspStatus?.Count ?? 0;



        //               foreach (var cam in response)
        //               {
        //                   if (string.IsNullOrWhiteSpace(cam.LiveUrl) ||
        //                       !Uri.TryCreate(cam.LiveUrl, UriKind.Absolute, out var uri))
        //                   {
        //                       cam.IsRtspValid = false;
        //                       //cam.IsRtspLive = false;
        //                       continue;
        //                   }

        //                   var path = uri.AbsolutePath.Trim('/');

        //                   if (!rtspStatus.TryGetValue(path, out var isReady))
        //                   {
        //                       cam.IsRtspValid = false;
        //                       //cam.IsRtspLive = false;
        //                   }
        //                   else
        //                   {
        //                       cam.IsRtspValid = true;
        //                       cam.IsRtspValid = isReady;
        //                   }
        //               }

        //               var filteredList = response
        //   .Where(c => !c.IsRtspValid && c.IsActive == true)
        //   .ToList();



        //               var pagedResponse = filteredList
        //                   .Skip(skip)
        //                   .Take(take)
        //                   .ToList();

        //               foreach (var cam in pagedResponse)
        //               {
        //                   string cameraId = GetCameraIdFromRtmp(cam.RtmpUrl);
        //                   if (string.IsNullOrWhiteSpace(cameraId))
        //                       continue;

        //                   try
        //                   {
        //                       cam.LatestSnapshot = await GetLatestSnapshot(cameraId);
        //                       cam.SnapshotTime = cam.LatestSnapshot.SnapshotTime;
        //                   }
        //                   catch
        //                   {
        //                       cam.LatestSnapshot = null;
        //                   }


        //               }
        //               return new ResponseViewModel
        //               {
        //                   Status = ResponseConstants.Success,
        //                   Data = pagedResponse,
        //                   TotalRecordCount = filteredList.Count()
        //               };
        //           }




        //           return new ResponseViewModel
        //           {
        //               Status = ResponseConstants.Success,
        //               Data = response,
        //               TotalRecordCount = totalCount
        //           };
        //       }
        //       catch (Exception ex)
        //       {
        //           Log.Error(ex, ex.Message);
        //           return new ResponseViewModel
        //           {
        //               Status = ResponseConstants.Error,
        //               Data = null,
        //               Message = ex.Message
        //           };
        //       }
        //   }



        [HttpPost("DashboardcameraLive")]
        public async Task<ResponseViewModel> DashboardcameraLive(DashboardCameraFilterModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
                string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    List<string> UserDivision = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }


                List<string> selectedDivision = model.DivisionIds;

                List<string> selectedDistrict = model.DistrictIds;


                if (!string.IsNullOrWhiteSpace(DepartmentIds))
                {
                    model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DistrictId))
                {
                    model.DistrictIds = currentUser.DistrictId.Split(",").Select(x => x.Trim()).ToList();
                }
                int TotalCount = 0;



                if (model.DivisionIds != null && selectedDivision != null && selectedDivision.Any())
                {
                    model.DivisionIds =
                        model.DivisionIds
                        .Where(d => selectedDivision.Contains(d))
                        .ToList();
                }


                if (model.DistrictIds != null && selectedDistrict != null && selectedDistrict.Any())
                {
                    model.DistrictIds =
                        model.DistrictIds
                        .Where(d => selectedDistrict.Contains(d))
                        .ToList();
                }
                if (string.IsNullOrWhiteSpace(model.ContractorCompanyName) && currentUser.FirstName.Contains("AV"))
                {
                    model.ContractorCompanyName = "pixous_technologies_private_limited";
                }


                int totalCount = 0;
                List<DashboardCameraModel> response = new();

                //if (model.type == "Report")
                //{
                    response = _workBAL.Dashboard_CameraReport(model, out totalCount);

                    // BAL already handles LIMIT/OFFSET — no need to re-paginate here

                    return new ResponseViewModel
                    {
                        Status = ResponseConstants.Success,
                        Data = response,
                        TotalRecordCount = totalCount
                    };
                //}

                //if (model.type == "Alert")
                //{
                //    response = _workBAL.Dashboard_CameraReport(model, out totalCount);

                //    //response = _workBAL.Dashboard_Alert_CameraReport(model, out totalCount);

                //    // BAL already handles LIMIT/OFFSET — no need to re-paginate here

                //    return new ResponseViewModel
                //    {
                //        Status = ResponseConstants.Success,
                //        Data = response,
                //        TotalRecordCount = totalCount
                //    };
                //}

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Success,
                    Data = response,
                    TotalRecordCount = totalCount
                };
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return new ResponseViewModel
                {
                    Status = ResponseConstants.Error,
                    Data = null,
                    Message = ex.Message
                };
            }
        }


        private string GetCameraIdFromRtmp(string rtmpUrl)
        {
            if (string.IsNullOrWhiteSpace(rtmpUrl)) return "";

            try
            {
                var uri = new Uri(rtmpUrl);
                return uri.AbsolutePath.Trim('/'); // cam2
            }
            catch
            {
                return "";
            }
        }

        private async Task<SnapshotModel?> GetLatestSnapshot(string cameraId)
        {
            if (string.IsNullOrWhiteSpace(cameraId))
                return null;

            string oldUrl = _configuration["CameraSettings:OldURL"];
            string newUrl = _configuration["CameraSettings:NewURL"];

            // Try OLD URL first
            var snapshot = await TryGetLatestSnapshot(oldUrl, cameraId);

            // If not found, try NEW URL
            if (snapshot == null)
            {
                snapshot = await TryGetLatestSnapshot(newUrl, cameraId);
            }

            return snapshot;
        }

        private async Task<SnapshotModel?> TryGetLatestSnapshot(
            string baseUrl,
            string cameraId)
        {
            try
            {
                using var client = new HttpClient();

                string snapshotUrl = $"{baseUrl}snapshots/{cameraId}/";

                string html = await client.GetStringAsync(snapshotUrl);

                var matches = Regex.Matches(
                    html,
                    @"\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.(jpg|jpeg|png)"
                );

                if (matches.Count == 0)
                    return null;

                var latest = matches
                    .Select(m => new
                    {
                        File = m.Value,
                        Time = DateTime.ParseExact(
                            Path.GetFileNameWithoutExtension(m.Value),
                            "yyyy-MM-dd_HH-mm-ss",
                            CultureInfo.InvariantCulture
                        )
                    })
                    .OrderByDescending(x => x.Time)
                    .First();

                return new SnapshotModel
                {
                    SnapshotUrl = snapshotUrl + latest.File,
                    SnapshotTime = latest.Time.ToString("dd-MM-yyyy HH:mm:ss")
                };
            }
            catch
            {
                return null;
            }
        }


        private string? GetLatestVideoUrl(string cameraId)
        {
            if (string.IsNullOrWhiteSpace(cameraId))
                return null;

            string oldUrl = _configuration["CameraSettings:OldURL"];
            string newUrl = _configuration["CameraSettings:NewURL"];

            // Try OLD URL first
            var video = TryGetLatestVideoUrl(oldUrl, cameraId);

            // If not found, try NEW URL
            if (string.IsNullOrWhiteSpace(video))
            {
                video = TryGetLatestVideoUrl(newUrl, cameraId);
            }

            return video;
        }

        private string? TryGetLatestVideoUrl(string baseUrl, string cameraId)
        {
            try
            {
                string recordingUrl = $"{baseUrl}recordings/{cameraId}/";

                using var client = new HttpClient();

                string html = client
                    .GetStringAsync(recordingUrl)
                    .GetAwaiter()
                    .GetResult();

                var matches = Regex.Matches(
                    html,
                    @"\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.mp4"
                );

                if (matches.Count == 0)
                    return null;

                var latest = matches
                    .Select(m => new
                    {
                        File = m.Value,
                        Time = DateTime.ParseExact(
                            Path.GetFileNameWithoutExtension(m.Value),
                            "yyyy-MM-dd_HH-mm-ss",
                            CultureInfo.InvariantCulture
                        )
                    })
                    .OrderByDescending(x => x.Time)
                    .First();

                return recordingUrl + latest.File;
            }
            catch
            {
                return null;
            }
        }



        [HttpPost("[action]")]
        [AllowAnonymous]
        public ResponseViewModel OneDashboardcameraCount(DashboardFilterModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
                string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    List<string> UserDivision = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }


                List<string> selectedDivision = model.DivisionIds;

                List<string> selectedDistrict = model.DistrictIds;


                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DistrictId))
                {
                    model.DistrictIds = currentUser.DistrictId.Split(",").Select(x => x.Trim()).ToList();
                }
                List<OnedashboardcameraStatusCountModel> responce = _workBAL.OneDashboard_Camera_Count(model, roleCode, userId, roleId);

                if (responce != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = responce,
                    };
                }
                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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
            
                [HttpPost("Dashboardcameracount")]
        public ResponseViewModel DashboardcameraCount(GetcameraStatusCountModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
                string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    List<string> UserDivision = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }


                List<string> selectedDivision = model.DivisionIds;

                List<string> selectedDistrict = model.DistrictIds;


                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DistrictId))
                {
                    model.DistrictIds = currentUser.DistrictId.Split(",").Select(x => x.Trim()).ToList();
                }
                int TotalCount = 0;



                if (model.DivisionIds != null && selectedDivision != null && selectedDivision.Any())
                {
                    model.DivisionIds =
                        model.DivisionIds
                        .Where(d => selectedDivision.Contains(d))
                        .ToList();
                }

                // District filter
                if (model.DistrictIds != null && selectedDistrict != null && selectedDistrict.Any())
                {
                    model.DistrictIds =
                        model.DistrictIds
                        .Where(d => selectedDistrict.Contains(d))
                        .ToList();
                }

                // model.DivisionIds = model.DivisionIds.Where(x => (selectedDivision != null && selectedDivision.Contains(x)) || selectedDivision == null || selectedDivision.Count() == 0).ToList();



                 var  responce = _workBAL.Dashboard_CameraCount(model);
                    
              
              
                




                if (responce != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = responce,
                        TotalRecordCount = TotalCount
                    };
                }

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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



        [HttpGet("GetTvMode")]
        //   [AllowAnonymous]
        //   public IActionResult GetTvMode()
        //   {
        //       TimeZoneInfo istZone =
        //           TimeZoneInfo.FindSystemTimeZoneById("India Standard Time");

        //       DateTime nowIst =
        //           TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, istZone);
        //       var timeSlots = _settingBAL.GetLiveConfiguration(
        //GeneralConfigurationCodeConst.LIVE_TIME_RANGES);
        //       var refreshseconds = _settingBAL.General_Conguration_Get(GeneralConfigurationCodeConst.TV_AUTO_REFRESH_INTERVAL_SECONDS);

        //       var slot = timeSlots.First();

        //       TimeSpan liveStart = TimeSpan.Parse(slot.FromTime);
        //       TimeSpan liveEnd = TimeSpan.Parse(slot.ToTime);

        //       TimeSpan nowTime = nowIst.TimeOfDay;

        //       string FormatHHmm(TimeSpan ts) =>
        //           $"{(int)ts.TotalHours:D2}:{ts.Minutes:D2}";

        //       if (nowTime >= liveStart && nowTime < liveEnd)
        //       {
        //           var remaining = liveEnd - nowTime;

        //           return Ok(new
        //           {
        //               mode = "LIVE",
        //               currentDateTime = nowIst.ToString("yyyy-MM-dd HH:mm"),
        //               liveRemainingTime = FormatHHmm(remaining),
        //               nextMode = "PLAYBACK",
        //               isLive = true,
        //               AutoRefresh = refreshseconds
        //           });
        //       }
        //       else
        //       {
        //           TimeSpan untilLive =
        //               nowTime < liveStart
        //                   ? liveStart - nowTime
        //                   : (TimeSpan.FromHours(24) - nowTime) + liveStart;

        //           return Ok(new
        //           {
        //               mode = "PLAYBACK",
        //               currentDateTime = nowIst.ToString("yyyy-MM-dd HH:mm"),
        //               liveStartsIn = FormatHHmm(untilLive),
        //               nextMode = "LIVE",
        //               isLive= false,
        //               AutoRefresh = refreshseconds

        //           });
        //       }
        //   }

        [AllowAnonymous]
        public IActionResult GetTvMode()
        {
            TimeZoneInfo istZone =
                TimeZoneInfo.FindSystemTimeZoneById("India Standard Time");

            DateTime nowIst =
                TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, istZone);

            TimeSpan nowTime = nowIst.TimeOfDay;

            var liveSlots = _settingBAL.GetLiveConfiguration(
                GeneralConfigurationCodeConst.LIVE_TIME_RANGES);

            var refreshseconds = _settingBAL.General_Conguration_Get(
                GeneralConfigurationCodeConst.TV_AUTO_REFRESH_INTERVAL_SECONDS);

            string FormatHHmm(TimeSpan ts) =>
                $"{(int)ts.TotalHours:D2}:{ts.Minutes:D2}";

            // Find if current time falls in any LIVE slot
            var currentLiveSlot = liveSlots
                .Select(slot => new
                {
                    Start = TimeSpan.Parse(slot.FromTime),
                    End = TimeSpan.Parse(slot.ToTime)
                })
                .FirstOrDefault(slot =>
                    nowTime >= slot.Start &&
                    nowTime < slot.End);

            // ==========================
            // LIVE MODE
            // ==========================
            if (currentLiveSlot != null)
            {
                var remaining = currentLiveSlot.End - nowTime;

                return Ok(new
                {
                    mode = "LIVE",
                    currentDateTime = nowIst.ToString("yyyy-MM-dd HH:mm:ss"),
                    liveRemainingTime = FormatHHmm(remaining),
                    nextMode = "PLAYBACK",
                    isLive = true,
                    AutoRefresh = refreshseconds
                });
            }

            // ==========================
            // PLAYBACK MODE
            // ==========================

            // Find next live slot today
            var nextLiveSlot = liveSlots
                .Select(slot => new
                {
                    Start = TimeSpan.Parse(slot.FromTime),
                    End = TimeSpan.Parse(slot.ToTime)
                })
                .Where(slot => slot.Start > nowTime)
                .OrderBy(slot => slot.Start)
                .FirstOrDefault();

            TimeSpan liveStartsIn;
            string nextLiveStartTime;

            if (nextLiveSlot != null)
            {
                // Next slot available today
                liveStartsIn = nextLiveSlot.Start - nowTime;
                nextLiveStartTime = nextLiveSlot.Start.ToString(@"hh\:mm\:ss");
            }
            else
            {
                // No more slots today, calculate first slot tomorrow
                var firstSlotTomorrow = liveSlots
                    .Select(x => TimeSpan.Parse(x.FromTime))
                    .OrderBy(x => x)
                    .First();

                liveStartsIn =
                    (TimeSpan.FromHours(24) - nowTime) +
                    firstSlotTomorrow;

                nextLiveStartTime =
                    firstSlotTomorrow.ToString(@"hh\:mm\:ss");
            }

            return Ok(new
            {
                mode = "PLAYBACK",
                currentDateTime = nowIst.ToString("yyyy-MM-dd HH:mm:ss"),
                liveStartsIn = FormatHHmm(liveStartsIn),
                nextLiveStartTime = nextLiveStartTime,
                nextMode = "LIVE",
                isLive = false,
                AutoRefresh = refreshseconds
            });
        }

        [HttpGet("GetTvModeTest")]

        [AllowAnonymous]
        public IActionResult GetTvModeTest()

        {

            TimeZoneInfo istZone =

                TimeZoneInfo.FindSystemTimeZoneById("India Standard Time");

            DateTime nowIst =

                TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, istZone);

            // Total minutes since midnight

            int totalMinutes = (int)nowIst.TimeOfDay.TotalMinutes;

            // Each block = 5 minutes

            int currentBlock = totalMinutes / 5;

            bool isLive = currentBlock % 2 == 0;

            // Remaining time in current 5-minute block

            int minutesIntoBlock = totalMinutes % 5;

            int remainingMinutes = 5 - minutesIntoBlock;

            TimeSpan remaining = TimeSpan.FromMinutes(remainingMinutes);

            string FormatHHmm(TimeSpan ts) =>

                $"{(int)ts.TotalHours:D2}:{ts.Minutes:D2}";

            return Ok(new

            {

                mode = isLive ? "LIVE" : "PLAYBACK",

                currentDateTime = nowIst.ToString("yyyy-MM-dd HH:mm:ss"),

                remainingTime = FormatHHmm(remaining),

                nextMode = isLive ? "PLAYBACK" : "LIVE",

                isLive = isLive

            });

        }



        //[HttpGet("GetTvModeTest")]
        //[AllowAnonymous]
        //public IActionResult GetTvModeTest()
        //{
        //    TimeZoneInfo istZone =
        //        TimeZoneInfo.FindSystemTimeZoneById("India Standard Time");

        //    DateTime nowIst =
        //        TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, istZone);

        //    TimeSpan liveStart = new TimeSpan(11, 0, 0); // 11 AM
        //    TimeSpan liveEnd = new TimeSpan(18, 0, 0); // 6 PM

        //    TimeSpan nowTime = nowIst.TimeOfDay;

        //    string FormatHHmm(TimeSpan ts) =>
        //        $"{(int)ts.TotalHours:D2}:{ts.Minutes:D2}";

        //    if (nowTime >= liveStart && nowTime < liveEnd)
        //    {
        //        //var remaining = liveEnd - nowTime;

        //        var remaining = TimeSpan.FromMinutes(1);

        //        return Ok(new
        //        {
        //            mode = "LIVE",
        //            currentDateTime = nowIst.ToString("yyyy-MM-dd HH:mm"),
        //            liveRemainingTime = FormatHHmm(remaining),
        //            nextMode = "PLAYBACK",
        //            isLive = true,
        //        });
        //    }
        //    else
        //    {
        //        TimeSpan untilLive =
        //            nowTime < liveStart
        //                ? liveStart - nowTime
        //                : (TimeSpan.FromHours(24) - nowTime) + liveStart;

        //        return Ok(new
        //        {
        //            mode = "PLAYBACK",
        //            currentDateTime = nowIst.ToString("yyyy-MM-dd HH:mm"),
        //            liveStartsIn = FormatHHmm(untilLive),
        //            nextMode = "LIVE",
        //            isLive = false,

        //        });
        //    }
        //}



        #endregion cameralive



        #region Drop DownFilter



        [HttpPost("GetAllDivision")]

        public ResponseViewModel GetAllDivision(DashboardCameraModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
                string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
                string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
                string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

                string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    List<string> UserDivision = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }


                List<string> selectedDivision = model.DivisionIds;


                if (!string.IsNullOrWhiteSpace(DepartmentIds))
                {
                    model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
                }
                if (!string.IsNullOrWhiteSpace(currentUser.DistrictId))
                {
                    model.DistrictIds = currentUser.DistrictId.Split(",").Select(x => x.Trim()).ToList();
                }

                model.DivisionIds = model.DivisionIds.Where(x => (selectedDivision != null && selectedDivision.Contains(x)) || selectedDivision == null || selectedDivision.Count() == 0).ToList();

                List<GetAllDivisionModel> responce = _workBAL.GetAllDivision(model);


                if (responce != null)
                {
                    return new ResponseViewModel()
                    {
                        Status = ResponseConstants.Success,
                        Data = responce,
                    };
                }

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Failed,
                    Data = null,
                    Message = "Somthing went wrong"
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



        [HttpPost("GetAllDistrict")]
        public ResponseViewModel GetAllDistrict(DashboardCameraModel model)
        {
            try
            {
                string userId = User.Claims.Where(x => x.Type == Constants.UserId)
                                           .FirstOrDefault()?.Value ?? "";

                AccountUserModel currentUser =
                    _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault()
                    ?? new AccountUserModel();

                List<string> selectedDivision = model.DivisionIds;

                if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
                {
                    model.DivisionIds = currentUser.DivisionId
                                        .Split(",")
                                        .Select(x => x.Trim())
                                        .ToList();
                }

                
                if (selectedDivision != null && selectedDivision.Count > 0)
                {
                    model.DivisionIds = selectedDivision;
                }

                
                if (!string.IsNullOrWhiteSpace(currentUser.DistrictId))
                {
                    model.DistrictIds = currentUser.DistrictId
                                        .Split(",")
                                        .Select(x => x.Trim())
                                        .ToList();
                }
                else
                {
                    model.DistrictIds = new List<string>();
                }

                
                List<GetAllDistrictModel> response =
                    _workBAL.GetAllDistrict(model);

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Success,
                    Data = response
                };
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);

                return new ResponseViewModel()
                {
                    Status = ResponseConstants.Error,
                    Message = ex.Message
                };
            }
        }



        [HttpPost("GetAllMainCategory")]
        public ResponseViewModel GetAllMainCategory(
       [FromQuery] string divisionId,
       [FromQuery] string districtId)
        {
            try
            {
                string userId = User.Claims.FirstOrDefault(x => x.Type == Constants.UserId)?.Value ?? "";

                AccountUserModel currentUser =
                    _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault()
                    ?? new AccountUserModel();

                
                var userDivisions = !string.IsNullOrWhiteSpace(currentUser.DivisionId)
                    ? currentUser.DivisionId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                             .Select(x => x.Trim()).ToList()
                    : new List<string>();

                var userDistricts = !string.IsNullOrWhiteSpace(currentUser.DistrictId)
                    ? currentUser.DistrictId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                             .Select(x => x.Trim()).ToList()
                    : new List<string>();

                
                var selectedDivisions = !string.IsNullOrWhiteSpace(divisionId)
                    ? divisionId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                .Select(x => x.Trim()).ToList()
                    : new List<string>();

                var selectedDistricts = !string.IsNullOrWhiteSpace(districtId)
                    ? districtId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                .Select(x => x.Trim()).ToList()
                    : new List<string>();

                
                var finalDivisions = selectedDivisions.Any()
                   ? userDivisions.Intersect(selectedDivisions).ToList()
                   : userDivisions;

                var finalDistricts = selectedDistricts.Any()
                   ? userDistricts.Intersect(selectedDistricts).ToList()
                   : userDistricts;

                
                var model = new DashboardCameraModel
                {
                    DivisionIds = finalDivisions,
                    DistrictIds = finalDistricts
                };

                // ----------------------------
                // ✅ DEPARTMENT FILTER
                // ----------------------------
                string departmentIdsClaim =
                    User.Claims.FirstOrDefault(x => x.Type == Constants.DepartmentId)?.Value ?? "";

                if (!string.IsNullOrWhiteSpace(departmentIdsClaim))
                {
                    model.DepartmentIds = departmentIdsClaim
                        .Split(',', StringSplitOptions.RemoveEmptyEntries)
                        .Select(x => x.Trim())
                        .ToList();
                }

                // ----------------------------
                // ✅ DATA CALL
                // ----------------------------
                var result = _workBAL.GetAllMainCategory(model);

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Success,
                    Data = result ?? new List<WorkTypeModel>()
                };
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Error,
                    Message = ex.Message
                };
            }
        }





        [HttpPost("GetAllSubCategory")]
        public ResponseViewModel GetAllSubCategory(
    [FromQuery] string divisionId,
    [FromQuery] string districtId,
    [FromQuery] string mainCategory)
        {
            try
            {
                string userId = User.Claims.FirstOrDefault(x => x.Type == Constants.UserId)?.Value ?? "";

                AccountUserModel currentUser =
                    _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault()
                    ?? new AccountUserModel();

                // ----------------------------
                // ✅ USER ALLOWED AREAS
                // ----------------------------
                var userDivisions = !string.IsNullOrWhiteSpace(currentUser.DivisionId)
                    ? currentUser.DivisionId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                             .Select(x => x.Trim()).ToList()
                    : new List<string>();

                var userDistricts = !string.IsNullOrWhiteSpace(currentUser.DistrictId)
                    ? currentUser.DistrictId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                             .Select(x => x.Trim()).ToList()
                    : new List<string>();

                // ----------------------------
                // ✅ UI SELECTED FILTERS
                // ----------------------------
                var selectedDivisions = !string.IsNullOrWhiteSpace(divisionId)
                    ? divisionId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                .Select(x => x.Trim()).ToList()
                    : new List<string>();

                var selectedDistricts = !string.IsNullOrWhiteSpace(districtId)
                    ? districtId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                .Select(x => x.Trim()).ToList()
                    : new List<string>();

                // ----------------------------
                // ✅ FINAL FILTER (SECURE)
                // ----------------------------
                var finalDivisions = selectedDivisions.Any()
                   ? userDivisions.Intersect(selectedDivisions).ToList()
                   : userDivisions;

                var finalDistricts = selectedDistricts.Any()
                   ? userDistricts.Intersect(selectedDistricts).ToList()
                   : userDistricts;

                // ----------------------------
                // ✅ BUILD MODEL FOR DAL
                // ----------------------------
                var model = new DashboardCameraModel
                {
                    DivisionIds = finalDivisions,
                    DistrictIds = finalDistricts,
                    mainCategory = mainCategory ?? string.Empty
                };

                // ----------------------------
                // ✅ DEPARTMENT FILTER
                // ----------------------------
                string departmentIdsClaim =
                    User.Claims.FirstOrDefault(x => x.Type == Constants.DepartmentId)?.Value ?? "";

                if (!string.IsNullOrWhiteSpace(departmentIdsClaim))
                {
                    model.DepartmentIds = departmentIdsClaim
                        .Split(',', StringSplitOptions.RemoveEmptyEntries)
                        .Select(x => x.Trim())
                        .ToList();
                }

                // ----------------------------
                // ✅ DATA CALL
                // ----------------------------
                var result = _workBAL.GetAllSubCategory(model);

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Success,
                    Data = result ?? new List<SubWorkTypeModel>()
                };
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Error,
                    Message = ex.Message
                };
            }
        }



        //[HttpPost("GetAllSubCategory")]

        //public ResponseViewModel GetAllSubCategory(DashboardCameraModel model)
        //{
        //    try
        //    {
        //        string userId = User.Claims.Where(x => x.Type == Constants.UserId)?.FirstOrDefault()?.Value ?? "";
        //        string roleCode = User.Claims.Where(x => x.Type == Constants.RoleCode)?.FirstOrDefault()?.Value ?? "";
        //        string roleId = User.Claims.Where(x => x.Type == Constants.RoleId)?.FirstOrDefault()?.Value ?? "";
        //        string UserGroupName = User.Claims.Where(x => x.Type == Constants.UserGroupName)?.FirstOrDefault()?.Value ?? "";

        //        AccountUserModel currentUser = _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault() ?? new AccountUserModel();

        //        string DepartmentIds = User.Claims.Where(x => x.Type == Constants.DepartmentId)?.FirstOrDefault()?.Value ?? "";
        //        if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
        //        {
        //            List<string> UserDivision = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
        //        }


        //        List<string> selectedDivision = model.DivisionIds;


        //        if (!string.IsNullOrWhiteSpace(DepartmentIds))
        //        {
        //            model.DepartmentIds = DepartmentIds.Split(",").Select(x => x.Trim()).ToList();
        //        }
        //        if (!string.IsNullOrWhiteSpace(currentUser.DivisionId))
        //        {
        //            model.DivisionIds = currentUser.DivisionId.Split(",").Select(x => x.Trim()).ToList();
        //        }
        //        if (!string.IsNullOrWhiteSpace(currentUser.DistrictId))
        //        {
        //            model.DistrictIds = currentUser.DistrictId.Split(",").Select(x => x.Trim()).ToList();
        //        }

        //        model.DivisionIds = model.DivisionIds.Where(x => (selectedDivision != null && selectedDivision.Contains(x)) || selectedDivision == null || selectedDivision.Count() == 0).ToList();

        //        List<SubWorkTypeModel> responce = _workBAL.GetAllSubCategory(model);


        //        if (responce != null)
        //        {
        //            return new ResponseViewModel()
        //            {
        //                Status = ResponseConstants.Success,
        //                Data = responce,
        //            };
        //        }

        //        return new ResponseViewModel()
        //        {
        //            Status = ResponseConstants.Failed,
        //            Data = null,
        //            Message = "Somthing went wrong"
        //        };
        //    }

        //    catch (Exception ex)
        //    {
        //        Log.Error(ex, ex.Message);

        //        return new ResponseViewModel()
        //        {
        //            Status = ResponseConstants.Error,
        //            Data = null,
        //            Message = ex.Message
        //        };
        //    }



        //}




        [HttpPost("GetAllWorkStatus")]

        public ResponseViewModel GetAllWorkStatus( string divisionId,
     string districtId,
  string mainCategory,
    string subcategory)
        {
            try
            {
                string userId = User.Claims.FirstOrDefault(x => x.Type == Constants.UserId)?.Value ?? "";

                AccountUserModel currentUser =
                    _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault()
                    ?? new AccountUserModel();

                // ----------------------------
                // ✅ USER ALLOWED AREAS
                // ----------------------------
                var userDivisions = !string.IsNullOrWhiteSpace(currentUser.DivisionId)
                    ? currentUser.DivisionId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                             .Select(x => x.Trim()).ToList()
                    : new List<string>();

                var userDistricts = !string.IsNullOrWhiteSpace(currentUser.DistrictId)
                    ? currentUser.DistrictId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                             .Select(x => x.Trim()).ToList()
                    : new List<string>();

                // ----------------------------
                // ✅ UI SELECTED FILTERS
                // ----------------------------
                var selectedDivisions = !string.IsNullOrWhiteSpace(divisionId)
                    ? divisionId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                .Select(x => x.Trim()).ToList()
                    : new List<string>();

                var selectedDistricts = !string.IsNullOrWhiteSpace(districtId)
                    ? districtId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                .Select(x => x.Trim()).ToList()
                    : new List<string>();

                // ----------------------------
                // ✅ FINAL FILTER (SECURE)
                // ----------------------------
                var finalDivisions = selectedDivisions.Any()
                   ? userDivisions.Intersect(selectedDivisions).ToList()
                   : userDivisions;

                var finalDistricts = selectedDistricts.Any()
                   ? userDistricts.Intersect(selectedDistricts).ToList()
                   : userDistricts;

                // ----------------------------
                // ✅ BUILD MODEL FOR DAL
                // ----------------------------
                var model = new DashboardCameraModel
                {
                    DivisionIds = finalDivisions,
                    DistrictIds = finalDistricts,
                    mainCategory = mainCategory ?? string.Empty,
                    subcategory = subcategory ?? string.Empty
                };

                // ----------------------------
                // ✅ DEPARTMENT FILTER
                // ----------------------------
                string departmentIdsClaim =
                    User.Claims.FirstOrDefault(x => x.Type == Constants.DepartmentId)?.Value ?? "";

                if (!string.IsNullOrWhiteSpace(departmentIdsClaim))
                {
                    model.DepartmentIds = departmentIdsClaim
                        .Split(',', StringSplitOptions.RemoveEmptyEntries)
                        .Select(x => x.Trim())
                        .ToList();
                }

                // ----------------------------
                // ✅ DATA CALL
                // ----------------------------
                var result = _workBAL.GetAllWorkStatus(model);

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Success,
                    Data = result ?? new List<WorkStatusModel>()
                };
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Error,
                    Message = ex.Message
                };
            }
        }





        

        [HttpPost("GetAllTenderNumber")]
        [AllowAnonymous]

        public ResponseViewModel GetAllTenderNumber([FromQuery] string divisionId,
    [FromQuery] string districtId,
    [FromQuery] string mainCategory,
     [FromQuery] string subcategory,
     [FromQuery] string WorkStatus)
        {
            try
            {
                string userId = User.Claims.FirstOrDefault(x => x.Type == Constants.UserId)?.Value ?? "";

                AccountUserModel currentUser =
                    _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault()
                    ?? new AccountUserModel();

                // ----------------------------
                // ✅ USER ALLOWED AREAS
                // ----------------------------
                var userDivisions = !string.IsNullOrWhiteSpace(currentUser.DivisionId)
                    ? currentUser.DivisionId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                             .Select(x => x.Trim()).ToList()
                    : new List<string>();

                var userDistricts = !string.IsNullOrWhiteSpace(currentUser.DistrictId)
                    ? currentUser.DistrictId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                             .Select(x => x.Trim()).ToList()
                    : new List<string>();

                // ----------------------------
                // ✅ UI SELECTED FILTERS
                // ----------------------------
                var selectedDivisions = !string.IsNullOrWhiteSpace(divisionId)
                    ? divisionId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                .Select(x => x.Trim()).ToList()
                    : new List<string>();

                var selectedDistricts = !string.IsNullOrWhiteSpace(districtId)
                    ? districtId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                .Select(x => x.Trim()).ToList()
                    : new List<string>();

                // ----------------------------
                // ✅ FINAL FILTER (SECURE)
                // ----------------------------
                var finalDivisions = selectedDivisions.Any()
                   ? userDivisions.Intersect(selectedDivisions).ToList()
                   : userDivisions;

                var finalDistricts = selectedDistricts.Any()
                   ? userDistricts.Intersect(selectedDistricts).ToList()
                   : userDistricts;

                // ----------------------------
                // ✅ BUILD MODEL FOR DAL
                // ----------------------------
                var model = new DashboardCameraModel
                {
                    DivisionIds = finalDivisions,
                    DistrictIds = finalDistricts,
                    mainCategory = mainCategory ?? string.Empty,
                    subcategory = subcategory ?? string.Empty,
                    WorkStatus = WorkStatus ?? string.Empty
                };

                // ----------------------------
                // ✅ DEPARTMENT FILTER
                // ----------------------------
                string departmentIdsClaim =
                    User.Claims.FirstOrDefault(x => x.Type == Constants.DepartmentId)?.Value ?? "";

                if (!string.IsNullOrWhiteSpace(departmentIdsClaim))
                {
                    model.DepartmentIds = departmentIdsClaim
                        .Split(',', StringSplitOptions.RemoveEmptyEntries)
                        .Select(x => x.Trim())
                        .ToList();
                }

                // ----------------------------
                // ✅ DATA CALL
                // ----------------------------
                var result = _workBAL.GetAllTenderNumber(model);

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Success,
                    Data = result ?? new List<TenderNumberModel>()
                };
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Error,
                    Message = ex.Message
                };
            }
        }






        [HttpPost("GetContractorName")]
        [AllowAnonymous]
        public ResponseViewModel GetContractorName([FromQuery] string divisionId,
    [FromQuery] string districtId,
    [FromQuery] string mainCategory,
     [FromQuery] string subcategory,
     [FromQuery] string WorkStatus,
     [FromQuery] string TenderNumber)
        {
            try
            {
                string userId = User.Claims.FirstOrDefault(x => x.Type == Constants.UserId)?.Value ?? "";

                AccountUserModel currentUser =
                    _settingBAL.User_Get(true, UserId: userId)?.FirstOrDefault()
                    ?? new AccountUserModel();

          
                var userDivisions = !string.IsNullOrWhiteSpace(currentUser.DivisionId)
                    ? currentUser.DivisionId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                             .Select(x => x.Trim()).ToList()
                    : new List<string>();

                var userDistricts = !string.IsNullOrWhiteSpace(currentUser.DistrictId)
                    ? currentUser.DistrictId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                             .Select(x => x.Trim()).ToList()
                    : new List<string>();

          
                var selectedDivisions = !string.IsNullOrWhiteSpace(divisionId)
                    ? divisionId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                .Select(x => x.Trim()).ToList()
                    : new List<string>();

                var selectedDistricts = !string.IsNullOrWhiteSpace(districtId)
                    ? districtId.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                .Select(x => x.Trim()).ToList()
                    : new List<string>();

         
                var finalDivisions = selectedDivisions.Any()
                   ? userDivisions.Intersect(selectedDivisions).ToList()
                   : userDivisions;

                var finalDistricts = selectedDistricts.Any()
                   ? userDistricts.Intersect(selectedDistricts).ToList()
                   : userDistricts;

         
                var model = new DashboardCameraModel
                {
                    DivisionIds = finalDivisions,
                    DistrictIds = finalDistricts,
                    mainCategory = mainCategory ?? string.Empty,
                    subcategory = subcategory ?? string.Empty,
                    WorkStatus = WorkStatus ?? string.Empty,
                    TenderNumber= TenderNumber ?? string.Empty
                };

          
                string departmentIdsClaim =
                    User.Claims.FirstOrDefault(x => x.Type == Constants.DepartmentId)?.Value ?? "";

                if (!string.IsNullOrWhiteSpace(departmentIdsClaim))
                {
                    model.DepartmentIds = departmentIdsClaim
                        .Split(',', StringSplitOptions.RemoveEmptyEntries)
                        .Select(x => x.Trim())
                        .ToList();
                }

                // ----------------------------
                // ✅ DATA CALL
                // ----------------------------
                var result = _workBAL.GetContractorName(model);

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Success,
                    Data = result ?? new List<ContractorCompanyNameModel>()
                };
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Error,
                    Message = ex.Message
                };
            }
        }




















        #endregion Filter Drop DownFilter

    }
}

