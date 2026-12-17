using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Model.ViewModel
{
    public class ResponseViewModel
    {
        public string? Status { get; set; }
        public object? Data { get; set; }
        public string? Message { get; set; }
        public string? ErrorCode { get; set; }
        public int? TotalRecordCount { get; set; }
    }

    public class GeneralConfigurationModel1
    {
        public string Code { get; set; } = string.Empty;
        public string Value { get; set; } = string.Empty;
    }

    public class GeneralConfigurationModel
    {
        public string Code { get; set; } = string.Empty;

        public string Value { get; set; } = string.Empty;

      
        public List<TimeSlotModel>? TimeSlots { get; set; }
    }

    public class TimeSlotModel
    {
        public string FromTime { get; set; } = string.Empty; 
        public string ToTime { get; set; } = string.Empty;   
    }

}
